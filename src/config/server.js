/**
 * Configuração do servidor backend (Node.js)
 * Executar com: node src/config/server.js
 */

const express = require('express')
const http = require('http')
const { Server } = require('socket.io')
const cors = require('cors')

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
})

const PORT = process.env.PORT || 4000
const rooms = new Map()

// Middleware
app.use(cors())
app.use(express.json())

// Rota de teste
app.get('/', (req, res) => {
  res.json({ message: 'RPG Maestro 3D Server', status: 'running' })
})

// WebSocket events
io.on('connection', (socket) => {
  console.log(`⚡ Usuário conectado: ${socket.id}`)
  
  socket.on('player-join', ({ name, timestamp }) => {
    console.log(`👤 ${name} entrou`)
    socket.broadcast.emit('player-joined', { id: socket.id, name, timestamp })
  })
  
  socket.on('join-room', ({ roomId }) => {
    socket.join(roomId)
    console.log(`🚪 ${socket.id} entrou na sala ${roomId}`)
  })
  
  socket.on('leave-room', () => {
    console.log(`🚪 ${socket.id} saiu`)
  })
  
  socket.on('player-move', ({ position }) => {
    socket.to(socket.rooms).emit('player-moved', { 
      playerId: socket.id, 
      position 
    })
  })
  
  socket.on('map-update', ({ map }) => {
    socket.to(socket.rooms).emit('map-updated', { map })
  })

  socket.on('player-action', ({ action, data }) => {
    const payload = { action, data, playerId: socket.id }
    for (const room of socket.rooms) {
      if (room === socket.id) continue
      socket.to(room).emit('player-action', payload)
    }
  })
  
  socket.on('disconnect', () => {
    console.log(`❌ Usuário desconectado: ${socket.id}`)
    socket.broadcast.emit('player-left', socket.id)
  })
})

server.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`)
})

module.exports = { app, server, io }