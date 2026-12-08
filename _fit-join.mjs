import { io } from 'socket.io-client'
const code = process.argv[2]
const socket = io('http://127.0.0.1:3001', { transports: ['websocket'] })
socket.on('connect', () => {
  socket.emit('player:join', { code, nickname: 'Ada', playerToken: 'player-fit-1' }, (res) => {
    console.log(JSON.stringify(res))
    socket.disconnect()
    process.exit(res?.ok ? 0 : 1)
  })
})
setTimeout(() => process.exit(1), 8000)
