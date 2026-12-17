/**
 * Servidor backend RPG Maestro 3D (ESM)
 * Executar: npm run server
 */
import express from 'express'
import http from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT = path.resolve(__dirname, '../..')
const DATA_DIR = path.join(ROOT, 'server-data')
const ASSETS_DIR = path.join(DATA_DIR, 'assets')
const CAMPAIGNS_DIR = path.join(DATA_DIR, 'campaigns')

for (const dir of [DATA_DIR, ASSETS_DIR, CAMPAIGNS_DIR]) {
  fs.mkdirSync(dir, { recursive: true })
}

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE'] },
  maxHttpBufferSize: 25e6
})

const PORT = process.env.PORT || 4000

/** @type {Map<string, object>} */
const rooms = new Map()
/** inviteCode → roomId */
const inviteCodes = new Map()
/** socketId → { roomId, playerId } */
const socketMeta = new Map()

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, ASSETS_DIR),
    filename: (req, file, cb) => {
      const id = String(req.params.id || req.body?.id || '').trim()
      const safe = id.replace(/[^a-zA-Z0-9_-]/g, '')
      const ext = path.extname(file.originalname || '') || ''
      cb(null, `${safe || `asset-${Date.now()}`}${ext}`)
    }
  }),
  limits: { fileSize: 80 * 1024 * 1024 }
})

app.use(cors())
app.use(express.json({ limit: '8mb' }))

function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)]
  if (inviteCodes.has(code)) return generateInviteCode()
  return code
}

function defaultMap() {
  return {
    size: { width: 50, height: 50 },
    floorColor: '#3a3a4a',
    doors: [],
    entities: [],
    environment: null,
    atmosphere: null,
    waypoints: []
  }
}

function publicPlayers(room) {
  return Object.values(room.players || {})
}

function emitPlayersUpdate(room) {
  io.to(room.id).emit('players-update', publicPlayers(room))
}

function stripMapForWire(map) {
  if (!map) return defaultMap()
  const env = map.environment
    ? { ...map.environment, objectUrl: null }
    : null
  const entities = Array.isArray(map.entities)
    ? map.entities.map((e) => {
        if (!e?.properties) return e
        const props = { ...e.properties, imageUrl: null, objectUrl: null }
        if (Array.isArray(props.spriteVariants)) {
          props.spriteVariants = props.spriteVariants.map((v) => ({
            ...v,
            imageUrl: null
          }))
        }
        return { ...e, properties: props }
      })
    : []
  return { ...map, environment: env, entities }
}

function persistCampaign(room) {
  try {
    const file = path.join(CAMPAIGNS_DIR, `${room.inviteCode}.json`)
    const payload = {
      id: room.id,
      name: room.name,
      inviteCode: room.inviteCode,
      master: room.master,
      map: stripMapForWire(room.map),
      settings: room.settings,
      combat: room.combat || null,
      notes: room.notes || '',
      chatLog: (room.chatLog || []).slice(-200),
      updatedAt: new Date().toISOString()
    }
    fs.writeFileSync(file, JSON.stringify(payload, null, 2), 'utf8')
  } catch (err) {
    console.warn('Falha ao persistir campanha:', err?.message)
  }
}

function loadCampaignByCode(code) {
  try {
    const file = path.join(CAMPAIGNS_DIR, `${String(code).toUpperCase()}.json`)
    if (!fs.existsSync(file)) return null
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

function getOrCreateRoom({ roomId, inviteCode, name, masterId, map, settings }) {
  if (inviteCode) {
    const existingId = inviteCodes.get(String(inviteCode).toUpperCase())
    if (existingId && rooms.has(existingId)) return rooms.get(existingId)
    const saved = loadCampaignByCode(inviteCode)
    if (saved) {
      const room = {
        id: saved.id || roomId || `room_${Date.now()}`,
        name: saved.name || name || 'Campanha',
        inviteCode: saved.inviteCode || String(inviteCode).toUpperCase(),
        master: masterId || saved.master || null,
        map: saved.map || defaultMap(),
        players: {},
        settings: saved.settings || {
          allowChat: true,
          allowRoll: true,
          allowMapEdit: true,
          fogOfWar: false
        },
        combat: saved.combat || null,
        notes: saved.notes || '',
        chatLog: saved.chatLog || [],
        createdAt: saved.updatedAt || new Date().toISOString()
      }
      rooms.set(room.id, room)
      inviteCodes.set(room.inviteCode, room.id)
      return room
    }
  }

  if (roomId && rooms.has(roomId)) return rooms.get(roomId)

  const code = (inviteCode && String(inviteCode).toUpperCase()) || generateInviteCode()
  const id = roomId || `room_${Date.now().toString(36)}`
  const room = {
    id,
    name: name || 'Nova Sala',
    inviteCode: code,
    master: masterId || null,
    map: map || defaultMap(),
    players: {},
    settings: settings || {
      allowChat: true,
      allowRoll: true,
      allowMapEdit: true,
      fogOfWar: false
    },
    combat: null,
    notes: '',
    chatLog: [],
    createdAt: new Date().toISOString()
  }
  rooms.set(room.id, room)
  inviteCodes.set(room.inviteCode, room.id)
  return room
}

app.get('/', (_req, res) => {
  res.json({
    message: 'RPG Maestro 3D Server',
    status: 'running',
    version: '1.1.0',
    rooms: rooms.size
  })
})

app.get('/assets/:id', (req, res) => {
  const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '')
  if (!id) return res.status(400).json({ error: 'id inválido' })

  const files = fs.readdirSync(ASSETS_DIR).filter((f) => f.startsWith(id))
  if (!files.length) {
    // também aceita arquivo JSON legado / meta
    const metaPath = path.join(ASSETS_DIR, `${id}.json`)
    if (fs.existsSync(metaPath)) {
      return res.sendFile(metaPath)
    }
    return res.status(404).json({ error: 'asset não encontrado' })
  }

  // prefer binary over .json sidecar
  const binary = files.find((f) => !f.endsWith('.json')) || files[0]
  const full = path.join(ASSETS_DIR, binary)
  res.sendFile(full)
})

app.post('/assets/:id', upload.single('file'), (req, res) => {
  const id = String(req.params.id || '').replace(/[^a-zA-Z0-9_-]/g, '')
  if (!id) return res.status(400).json({ error: 'id inválido' })
  if (!req.file) return res.status(400).json({ error: 'arquivo ausente' })

  const meta = {
    id,
    name: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    filename: req.file.filename,
    savedAt: new Date().toISOString()
  }
  fs.writeFileSync(path.join(ASSETS_DIR, `${id}.json`), JSON.stringify(meta, null, 2))
  res.json({ ok: true, asset: meta, remoteUrl: `/assets/${id}` })
})

app.get('/campaigns/:code', (req, res) => {
  const saved = loadCampaignByCode(req.params.code)
  if (!saved) return res.status(404).json({ error: 'campanha não encontrada' })
  res.json(saved)
})

app.put('/campaigns/:code', (req, res) => {
  const code = String(req.params.code || '').toUpperCase()
  const body = req.body || {}
  const room = getOrCreateRoom({
    inviteCode: code,
    roomId: body.id,
    name: body.name,
    masterId: body.master,
    map: body.map,
    settings: body.settings
  })
  if (body.map) room.map = body.map
  if (body.notes != null) room.notes = body.notes
  if (body.combat != null) room.combat = body.combat
  if (body.chatLog) room.chatLog = body.chatLog
  persistCampaign(room)
  res.json({ ok: true, inviteCode: room.inviteCode, id: room.id })
})

io.on('connection', (socket) => {
  console.log(`⚡ Usuário conectado: ${socket.id}`)

  socket.on('player-join', ({ name, timestamp }) => {
    socket.data.playerName = name || 'Jogador'
    socket.broadcast.emit('player-joined', {
      id: socket.id,
      name: socket.data.playerName,
      timestamp: timestamp || Date.now()
    })
  })

  socket.on('join-room', (payload = {}) => {
    const {
      roomId,
      inviteCode,
      player,
      create,
      map,
      settings
    } = payload

    const room = getOrCreateRoom({
      roomId,
      inviteCode: inviteCode || (create ? undefined : inviteCode),
      name: payload.roomName,
      masterId: player?.isMaster ? player.id : null,
      map,
      settings
    })

    // leave previous
    const prev = socketMeta.get(socket.id)
    if (prev?.roomId && prev.roomId !== room.id) {
      socket.leave(prev.roomId)
      const oldRoom = rooms.get(prev.roomId)
      if (oldRoom?.players?.[prev.playerId]) {
        delete oldRoom.players[prev.playerId]
        emitPlayersUpdate(oldRoom)
      }
    }

    socket.join(room.id)
    const playerId = player?.id || socket.id
    const entry = {
      id: playerId,
      socketId: socket.id,
      name: player?.name || socket.data.playerName || 'Jogador',
      color: player?.color || '#4dabf7',
      position: player?.position || { x: 0, y: 0, z: 0 },
      isMaster: Boolean(player?.isMaster) || room.master === playerId,
      viewRole: player?.viewRole || (player?.isMaster ? 'master' : 'player'),
      connected: true
    }
    if (entry.isMaster) room.master = playerId
    room.players[playerId] = entry
    socketMeta.set(socket.id, { roomId: room.id, playerId })

    socket.emit('room-state', {
      room: {
        id: room.id,
        name: room.name,
        inviteCode: room.inviteCode,
        master: room.master,
        map: stripMapForWire(room.map),
        settings: room.settings,
        combat: room.combat,
        notes: room.notes
      },
      players: publicPlayers(room),
      chatLog: room.chatLog.slice(-50)
    })

    emitPlayersUpdate(room)
    socket.to(room.id).emit('player-joined', entry)
    console.log(`🚪 ${entry.name} entrou na sala ${room.inviteCode}`)
  })

  socket.on('leave-room', () => {
    const meta = socketMeta.get(socket.id)
    if (!meta) return
    const room = rooms.get(meta.roomId)
    if (room) {
      delete room.players[meta.playerId]
      socket.leave(room.id)
      emitPlayersUpdate(room)
      io.to(room.id).emit('player-left', meta.playerId)
      persistCampaign(room)
    }
    socketMeta.delete(socket.id)
  })

  socket.on('player-move', ({ position, playerId: pid } = {}) => {
    const meta = socketMeta.get(socket.id)
    if (!meta) return
    const room = rooms.get(meta.roomId)
    if (!room) return
    const id = pid || meta.playerId
    if (room.players[id]) {
      room.players[id].position = position
    }
    socket.to(room.id).emit('player-moved', { playerId: id, position })
  })

  socket.on('map-update', ({ map } = {}) => {
    const meta = socketMeta.get(socket.id)
    if (!meta) return
    const room = rooms.get(meta.roomId)
    if (!room) return
    room.map = stripMapForWire(map || room.map)
    socket.to(room.id).emit('map-updated', { map: room.map })
    persistCampaign(room)
  })

  socket.on('add-object', ({ object } = {}) => {
    const meta = socketMeta.get(socket.id)
    if (!meta || !object) return
    const room = rooms.get(meta.roomId)
    if (!room) return
    if (!Array.isArray(room.map.entities)) room.map.entities = []
    room.map.entities = room.map.entities.filter((e) => e.id !== object.id)
    room.map.entities.push(object)
    io.to(room.id).emit('object-added', object)
    persistCampaign(room)
  })

  socket.on('remove-object', ({ objectId } = {}) => {
    const meta = socketMeta.get(socket.id)
    if (!meta || !objectId) return
    const room = rooms.get(meta.roomId)
    if (!room) return
    room.map.entities = (room.map.entities || []).filter((e) => e.id !== objectId)
    io.to(room.id).emit('object-removed', objectId)
    persistCampaign(room)
  })

  socket.on('move-object', ({ objectId, position, updates } = {}) => {
    const meta = socketMeta.get(socket.id)
    if (!meta || !objectId) return
    const room = rooms.get(meta.roomId)
    if (!room) return
    room.map.entities = (room.map.entities || []).map((e) =>
      e.id === objectId ? { ...e, ...(updates || {}), ...(position ? { position } : {}) } : e
    )
    socket.to(room.id).emit('object-moved', {
      objectId,
      position,
      updates
    })
  })

  socket.on('player-action', ({ action, data } = {}) => {
    const meta = socketMeta.get(socket.id)
    const payload = {
      action,
      data,
      playerId: meta?.playerId || socket.id
    }
    if (meta?.roomId) {
      const room = rooms.get(meta.roomId)
      if (room && action === 'chat') {
        const entry = {
          id: `chat_${Date.now()}`,
          ...payload,
          at: Date.now()
        }
        room.chatLog = [...(room.chatLog || []), entry].slice(-300)
        io.to(room.id).emit('chat-message', entry)
        return
      }
      if (room && action === 'combat-sync') {
        room.combat = data?.combat || null
        io.to(room.id).emit('combat-updated', room.combat)
        persistCampaign(room)
        return
      }
      if (room && action === 'atmosphere-cue') {
        if (data?.atmosphere) {
          room.map = {
            ...room.map,
            atmosphere: { ...(room.map.atmosphere || {}), ...data.atmosphere }
          }
        }
        io.to(room.id).emit('atmosphere-cue', data)
        return
      }
      if (room && action === 'settings') {
        room.settings = { ...room.settings, ...(data || {}) }
        io.to(room.id).emit('settings-updated', room.settings)
        persistCampaign(room)
        return
      }
      socket.to(meta.roomId).emit('player-action', payload)
    } else {
      socket.broadcast.emit('player-action', payload)
    }
  })

  socket.on('disconnect-player', ({ playerId } = {}) => {
    const meta = socketMeta.get(socket.id)
    if (!meta) return
    const room = rooms.get(meta.roomId)
    if (!room || room.master !== meta.playerId) return
    const target = Object.values(room.players).find((p) => p.id === playerId)
    if (!target?.socketId) return
    io.to(target.socketId).emit('error', { message: 'Desconectado pelo mestre' })
    const targetSocket = io.sockets.sockets.get(target.socketId)
    targetSocket?.disconnect(true)
  })

  socket.on('disconnect', () => {
    const meta = socketMeta.get(socket.id)
    if (meta) {
      const room = rooms.get(meta.roomId)
      if (room) {
        delete room.players[meta.playerId]
        emitPlayersUpdate(room)
        io.to(room.id).emit('player-left', meta.playerId)
        persistCampaign(room)
      }
      socketMeta.delete(socket.id)
    }
    console.log(`❌ Usuário desconectado: ${socket.id}`)
  })
})

server.listen(PORT, () => {
  console.log(`🚀 Servidor RPG Maestro em http://localhost:${PORT}`)
  console.log(`📁 Assets: ${ASSETS_DIR}`)
  console.log(`📁 Campanhas: ${CAMPAIGNS_DIR}`)
})

export { app, server, io, rooms }
