import { io } from 'socket.io-client'
import { GAME_CONFIG, SOCKET_EVENTS } from '../config/game'

/**
 * Serviço de conexão multiplayer
 */
class MultiplayerService {
  constructor() {
    this.socket = null
    this.isConnected = false
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.currentRoomId = null
  }

  /**
   * Conecta ao servidor multiplayer
   * @param {string} token - Token de autenticação
   * @param {string} playerName - Nome do jogador
   * @returns {Promise<boolean>}
   */
  async connect(token, playerName) {
    return new Promise((resolve, reject) => {
      let settled = false
      const finish = (ok, error) => {
        if (settled) return
        settled = true
        if (ok) resolve(true)
        else reject(error || new Error('Servidor indisponível'))
      }

      const timer = setTimeout(() => {
        finish(false, new Error('Servidor indisponível. Jogo local.'))
      }, 2500)

      try {
        this.socket = io(GAME_CONFIG.SERVER_URL, {
          transports: ['websocket'],
          reconnection: true,
          reconnectionAttempts: this.maxReconnectAttempts,
          reconnectionDelay: 1000,
          timeout: 2000,
          auth: { token }
        })

        this.socket.on('connect', () => {
          clearTimeout(timer)
          this.isConnected = true
          console.log('Conectado ao servidor multiplayer')

          this.socket.emit(SOCKET_EVENTS.PLAYER_JOIN, {
            name: playerName,
            timestamp: Date.now()
          })

          finish(true)
        })

        this.socket.on('disconnect', (reason) => {
          this.isConnected = false
          console.log('Desconectado:', reason)
        })

        this.socket.on('connect_error', (error) => {
          clearTimeout(timer)
          console.error('Erro de conexão:', error)
          finish(false, error)
        })

        this._setupEventListeners()
      } catch (error) {
        clearTimeout(timer)
        finish(false, error)
      }
    })
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.isConnected = false
      this.socket = null
      this.currentRoomId = null
    }
  }

  disconnectPlayer(playerId) {
    if (!this.socket || !this.isConnected) return
    this.socket.emit('disconnect-player', { playerId })
  }

  /**
   * Entra em uma sala (servidor autoritativo)
   * @param {string|object} roomIdOrPayload
   */
  joinRoom(roomIdOrPayload) {
    if (!this.socket || !this.isConnected) return
    const payload =
      typeof roomIdOrPayload === 'string'
        ? { roomId: roomIdOrPayload }
        : roomIdOrPayload || {}
    this.currentRoomId = payload.roomId || payload.inviteCode || null
    this.socket.emit(SOCKET_EVENTS.ROOM_JOIN, payload)
  }

  leaveRoom() {
    if (!this.socket || !this.isConnected) return
    this.socket.emit(SOCKET_EVENTS.ROOM_LEAVE)
    this.currentRoomId = null
  }

  sendPositionUpdate(position, playerId = null) {
    if (!this.socket || !this.isConnected) return
    this.socket.emit(SOCKET_EVENTS.PLAYER_MOVE, { position, playerId })
  }

  sendAction(action, data = {}) {
    if (!this.socket || !this.isConnected) return
    this.socket.emit(SOCKET_EVENTS.PLAYER_ACTION, { action, data })
  }

  sendMapUpdate(map) {
    if (!this.socket || !this.isConnected) return
    this.socket.emit(SOCKET_EVENTS.MAP_UPDATE, { map })
  }

  addObject(object) {
    if (!this.socket || !this.isConnected) return
    this.socket.emit('add-object', { object })
  }

  removeObject(objectId) {
    if (!this.socket || !this.isConnected) return
    this.socket.emit('remove-object', { objectId })
  }

  moveObject(objectId, position, updates = null) {
    if (!this.socket || !this.isConnected) return
    this.socket.emit('move-object', { objectId, position, updates })
  }

  sendChat(message, extra = {}) {
    this.sendAction('chat', { message, ...extra })
  }

  sendCombatSync(combat) {
    this.sendAction('combat-sync', { combat })
  }

  sendAtmosphereCue(atmosphere, label = '') {
    this.sendAction('atmosphere-cue', { atmosphere, label })
  }

  _setupEventListeners() {
    const relay = (socketEvent, localEvent, mapFn = (d) => d) => {
      this.socket.on(socketEvent, (data) => {
        this._emitLocal(localEvent, mapFn(data))
      })
    }

    relay(SOCKET_EVENTS.PLAYERS_UPDATE, 'players:update')
    relay('player-joined', 'player:joined')
    relay(SOCKET_EVENTS.PLAYER_LEAVE, 'player:left')
    relay(SOCKET_EVENTS.MAP_UPDATED, 'map:updated', (data) => data?.map ?? data)
    relay(SOCKET_EVENTS.OBJECT_ADDED, 'object:added')
    relay(SOCKET_EVENTS.OBJECT_REMOVED, 'object:removed')
    relay(SOCKET_EVENTS.OBJECT_MOVED, 'object:moved')
    relay(SOCKET_EVENTS.PLAYER_ACTION, 'player:action')
    relay('player-moved', 'player:moved')
    relay('room-state', 'room:state')
    relay('chat-message', 'chat:message')
    relay('combat-updated', 'combat:updated')
    relay('atmosphere-cue', 'atmosphere:cue')
    relay('settings-updated', 'settings:updated')
    relay('error', 'error')
  }

  _emitLocal(event, data) {
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent(event, { detail: data }))
    }
  }

  getConnectionStatus() {
    return this.isConnected
  }
}

export const multiplayerService = new MultiplayerService()
export default multiplayerService
