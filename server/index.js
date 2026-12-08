import express from 'express'
import http from 'http'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import { Server } from 'socket.io'
import {
  cleanCode,
  createGame,
  hostAdvance,
  joinGame,
  normalizeQuiz,
  present,
  startGame,
  submitAnswer,
  tick,
} from './logic.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 3001
const games = new Map()
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function makeCode() {
  let code = ''
  for (let i = 0; i < 5; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return code
}

function makeToken() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

function lanIp() {
  const nets = os.networkInterfaces()
  const candidates = []
  for (const [name, list] of Object.entries(nets)) {
    for (const net of list || []) {
      const v4 = net.family === 'IPv4' || net.family === 4
      if (!v4 || net.internal) continue
      candidates.push({ name, address: net.address })
    }
  }
  const preferred = candidates.find(
    (item) =>
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(item.address) &&
      !/vEthernet|WSL|Virtual|Hyper-V|Loopback/i.test(item.name)
  )
  return (preferred || candidates[0] || {}).address || null
}

function findGame(code) {
  return games.get(cleanCode(code)) || null
}

const app = express()
const server = http.createServer(app)
const io = new Server(server)

app.use(express.json({ limit: '200kb' }))

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

app.post('/api/games', (req, res) => {
  try {
    const quiz = normalizeQuiz(req.body)
    let code = makeCode()
    while (games.has(code)) code = makeCode()
    const hostToken = makeToken()
    const game = createGame({ code, hostToken, ...quiz })
    games.set(code, game)
    res.json({ code, hostToken })
  } catch (error) {
    res.status(400).json({ error: error.message || 'Could not create the quiz.' })
  }
})

function broadcast(game) {
  const now = Date.now()
  const ip = lanIp()
  for (const socket of io.of('/').sockets.values()) {
    if (socket.data.code !== game.code) continue
    const view = present(
      game,
      { role: socket.data.role, playerToken: socket.data.playerToken || null },
      now
    )
    if (socket.data.role === 'host') view.lanIp = ip
    socket.emit('game', view)
  }
}

function ackError(ack, error) {
  if (typeof ack === 'function') ack({ ok: false, error: error.message || 'Something went wrong.' })
}

function ackOk(ack) {
  if (typeof ack === 'function') ack({ ok: true })
}

function attach(socket, game, role, playerToken) {
  socket.join(game.code)
  socket.data.code = game.code
  socket.data.role = role
  socket.data.playerToken = playerToken || null
}

io.on('connection', (socket) => {
  socket.on('game:preview', (payload, ack) => {
    const game = findGame(payload?.code)
    if (!game) return ackError(ack, new Error('No game found with that code.'))
    if (typeof ack === 'function') {
      ack({ ok: true, title: game.title, phase: game.phase, playerCount: game.players.length })
    }
  })

  socket.on('host:watch', (payload, ack) => {
    const game = findGame(payload?.code)
    if (!game) return ackError(ack, new Error('No game found with that code.'))
    if (game.hostToken !== payload?.hostToken) return ackError(ack, new Error('Only the host can open this screen.'))
    attach(socket, game, 'host', null)
    ackOk(ack)
    broadcast(game)
  })

  socket.on('player:watch', (payload, ack) => {
    const game = findGame(payload?.code)
    if (!game) return ackError(ack, new Error('No game found with that code.'))
    const player = game.players.find((entry) => entry.token === payload?.playerToken)
    if (!player) return ackError(ack, new Error('Join with a nickname first.'))
    attach(socket, game, 'player', player.token)
    ackOk(ack)
    broadcast(game)
  })

  socket.on('spectate', (payload, ack) => {
    const game = findGame(payload?.code)
    if (!game) return ackError(ack, new Error('No game found with that code.'))
    attach(socket, game, 'spectator', null)
    ackOk(ack)
    broadcast(game)
  })

  socket.on('player:join', (payload, ack) => {
    const game = findGame(payload?.code)
    if (!game) return ackError(ack, new Error('No game found with that code.'))
    try {
      joinGame(game, { nickname: payload?.nickname, playerToken: payload?.playerToken }, Date.now())
      attach(socket, game, 'player', payload.playerToken)
      ackOk(ack)
      broadcast(game)
    } catch (error) {
      ackError(ack, error)
    }
  })

  socket.on('host:start', (payload, ack) => {
    const game = findGame(payload?.code)
    if (!game || socket.data.role !== 'host' || game.hostToken !== payload?.hostToken) {
      return ackError(ack, new Error('Only the host can start the game.'))
    }
    try {
      startGame(game, Date.now())
      ackOk(ack)
      broadcast(game)
    } catch (error) {
      ackError(ack, error)
    }
  })

  socket.on('host:advance', (payload, ack) => {
    const game = findGame(payload?.code)
    if (!game || socket.data.role !== 'host' || game.hostToken !== payload?.hostToken) {
      return ackError(ack, new Error('Only the host can do that.'))
    }
    hostAdvance(game, Date.now())
    ackOk(ack)
    broadcast(game)
  })

  socket.on('player:answer', (payload, ack) => {
    const game = findGame(payload?.code)
    if (!game || socket.data.role !== 'player') return ackError(ack, new Error('Join the game first.'))
    try {
      submitAnswer(game, socket.data.playerToken, payload?.choiceId, Date.now())
      tick(game, Date.now())
      ackOk(ack)
      broadcast(game)
    } catch (error) {
      ackError(ack, error)
    }
  })
})

setInterval(() => {
  const now = Date.now()
  for (const [code, game] of games) {
    if (game.phase === 'ended' && game.endedAt && now - game.endedAt > 30 * 60 * 1000) {
      games.delete(code)
      continue
    }
    if (tick(game, now)) broadcast(game)
  }
}, 200)

const dist = path.join(__dirname, '../dist')
app.use(express.static(dist))
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next()
  res.sendFile(path.join(dist, 'index.html'), (error) => {
    if (error) res.status(404).end()
  })
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`QuizRush server listening on ${PORT}`)
})
