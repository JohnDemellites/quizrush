import { io } from 'socket.io-client'

const quiz = {
  title: 'Rank colors',
  questions: [
    {
      text: 'Ready?',
      timeLimit: 20,
      correctChoiceId: 'a',
      choices: [
        { id: 'a', text: 'Yes' },
        { id: 'b', text: 'No' },
      ],
    },
  ],
}

const created = await fetch('http://localhost:3001/api/games', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(quiz),
}).then((response) => response.json())

function connect() {
  return io('http://localhost:3001', { transports: ['websocket'] })
}

function emit(socket, event, payload) {
  return new Promise((resolve, reject) => {
    socket.emit(event, payload, (result) => {
      if (!result?.ok) reject(new Error(result?.error || event))
      else resolve(result)
    })
  })
}

const host = connect()
await new Promise((resolve) => host.on('connect', resolve))
await emit(host, 'host:watch', { code: created.code, hostToken: created.hostToken })

for (const name of ['Ada', 'Leo', 'Mina']) {
  const player = connect()
  await new Promise((resolve) => player.on('connect', resolve))
  await emit(player, 'player:join', {
    code: created.code,
    nickname: name,
    playerToken: `${name}-token`,
  })
}

await emit(host, 'host:start', { code: created.code, hostToken: created.hostToken })
await emit(host, 'host:advance', { code: created.code, hostToken: created.hostToken })
await emit(host, 'host:advance', { code: created.code, hostToken: created.hostToken })
await emit(host, 'host:advance', { code: created.code, hostToken: created.hostToken })
console.log(created.code)
host.close()
process.exit(0)
