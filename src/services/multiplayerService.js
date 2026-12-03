import { io } from 'socket.io-client'
import { GAME_CONFIG } from '../config/game'

/**
 * Serviço de conexão multiplayer
 */
class MultiplayerService {
  constructor() {
    this.socket = null
    this.isConnected = false
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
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
          
          // Envia informações do jogador
          this.socket.emit('player-join', {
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

        // Ouve eventos do servidor
        this._setupEventListeners()
      } catch (error) {
        clearTimeout(timer)
        finish(false, error)
      }
    })
  }

  /**
   * Desconecta do servidor
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.isConnected = false
      this.socket = null
    }
  }

  /**
   * Desconecta um jogador específico (para uso do mestre)
   * @param {string} playerId - ID do jogador a desconectar
   */
  disconnectPlayer(playerId) {
    if (!this.socket || !this.isConnected) return
    
    this.socket.emit('disconnect-player', { playerId })
  }

  /**
   * Entra em uma sala
   * @param {string} roomId - ID da sala
   */
  joinRoom(roomId) {
    if (!this.socket || !this.isConnected) return
    
    this.socket.emit('join-room', { roomId })
  }

  /**
   * Sai da sala atual
   */
  leaveRoom() {
    if (!this.socket || !this.isConnected) return
    
    this.socket.emit('leave-room')
  }

  /**
   * Envia atualização de posição do jogador
   * @param {Object} position - Nova posição
   */
  sendPositionUpdate(position) {
    if (!this.socket || !this.isConnected) return
    
    this.socket.emit('player-move', { position })
  }

  /**
   * Envia interação do jogador
   * @param {string} action - Tipo de ação
   * @param {Object} data - Dados da ação
   */
  sendAction(action, data = {}) {
    if (!this.socket || !this.isConnected) return
    
    this.socket.emit('player-action', { action, data })
  }

  /**
   * Atualiza o estado da sala
   * @param {Object} map - Novo mapa
   */
  sendMapUpdate(map) {
    if (!this.socket || !this.isConnected) return
    
    this.socket.emit('map-update', { map })
  }

  /**
   * Adiciona um objeto ao mapa
   * @param {Object} object - Objeto a adicionar
   */
  addObject(object) {
    if (!this.socket || !this.isConnected) return
    
    this.socket.emit('add-object', { object })
  }

  /**
   * Remove um objeto do mapa
   * @param {string} objectId - ID do objeto
   */
  removeObject(objectId) {
    if (!this.socket || !this.isConnected) return
    
    this.socket.emit('remove-object', { objectId })
  }

  /**
   * Move um objeto no mapa
   * @param {string} objectId - ID do objeto
   * @param {Object} position - Nova posição
   */
  moveObject(objectId, position) {
    if (!this.socket || !this.isConnected) return
    
    this.socket.emit('move-object', { objectId, position })
  }

  /**
   * Envolve eventos do servidor
   * @private
   */
  _setupEventListeners() {
    // Atualização de jogadores
    this.socket.on('players-update', (players) => {
      this._emitLocal('players:update', players)
    })

    // Entrada de novo jogador
    this.socket.on('player-joined', (player) => {
      this._emitLocal('player:joined', player)
    })

    // Saída de jogador
    this.socket.on('player-left', (playerId) => {
      this._emitLocal('player:left', playerId)
    })

    // Atualização do mapa
    this.socket.on('map-updated', (map) => {
      this._emitLocal('map:updated', map)
    })

    // Novo objeto
    this.socket.on('object-added', (object) => {
      this._emitLocal('object:added', object)
    })

    // Objeto removido
    this.socket.on('object-removed', (objectId) => {
      this._emitLocal('object:removed', objectId)
    })

    // Objeto movido
    this.socket.on('object-moved', ({ objectId, position }) => {
      this._emitLocal('object:moved', { objectId, position })
    })

    // Ação de jogador
    this.socket.on('player-action', (action) => {
      this._emitLocal('player:action', action)
    })

    // Erro
    this.socket.on('error', (error) => {
      console.error('Erro do servidor:', error)
      this._emitLocal('error', error)
    })
  }

  /**
   * Emite evento local (para uso com event bus)
   * @param {string} event - Nome do evento
   * @param {*} data - Dados do evento
   * @private
   */
  _emitLocal(event, data) {
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent(event, { detail: data }))
    }
  }

  /**
   * Verifica se está conectado
   * @returns {boolean}
   */
  getConnectionStatus() {
    return this.isConnected
  }
}

// Singleton
export const multiplayerService = new MultiplayerService()
export default multiplayerService