import { GAME_CONFIG } from '../config/game'

// Gera UUID simples (sem dependência externa)
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

/**
 * Serviço de gerenciamento de salas
 */
class RoomService {
  constructor() {
    this.rooms = new Map()
    this.inviteCodes = new Map()
  }

  /**
   * Cria uma nova sala
   * @param {Object} roomData - Dados da sala
   * @returns {Object}
   */
  createRoom(roomData) {
    const roomId = roomData.id || generateUUID()
    const inviteCode = this._generateInviteCode()
    
    const room = {
      id: roomId,
      name: roomData.name || 'Nova Sala',
      map: roomData.map || {
        size: { width: 50, height: 50 },
        floorColor: '#3a3a4a',
        doors: [],
        entities: [],
        environment: null,
        atmosphere: {
          dayState: 'day',
          weather: 'clear',
          ambientTone: '#c8d6ff',
          ambientIntensity: 0.45,
          sunIntensity: 1.15,
          skyColor: '#4d8fd6',
          fogEnabled: true,
          fogDensity: 0.012,
          fogColor: '#9bb7d4',
          stormColor: '#4a5568',
          rainIntensity: 0.55,
          snowIntensity: 0.55,
          lightningEnabled: true,
          lightningIntensity: 0.7,
          auroraEnabled: false,
          auroraIntensity: 0.55,
          auroraColorA: '#4fd2a5',
          auroraColorB: '#6a7cff',
          skyPreset: null,
          presetTick: 0
        }
      },
      players: {},
      master: roomData.master || null,
      inviteCode,
      createdAt: new Date().toISOString(),
      isPublic: roomData.isPublic || false,
      maxPlayers: roomData.maxPlayers || 10,
      settings: {
        allowChat: true,
        allowRoll: true,
        allowMapEdit: true,
        fogOfWar: false
      }
    }

    this.rooms.set(roomId, room)
    this.inviteCodes.set(inviteCode, roomId)
    
    return room
  }

  /**
   * Encontra uma sala pelo código de convite
   * @param {string} inviteCode - Código de convite
   * @returns {Object|null}
   */
  findRoomByCode(inviteCode) {
    const roomId = this.inviteCodes.get(inviteCode)
    return roomId ? this.rooms.get(roomId) : null
  }

  /**
   * Remove uma sala
   * @param {string} roomId - ID da sala
   */
  removeRoom(roomId) {
    const room = this.rooms.get(roomId)
    if (room) {
      this.inviteCodes.delete(room.inviteCode)
      this.rooms.delete(roomId)
    }
  }

  /**
   * Atualiza os dados da sala
   * @param {string} roomId - ID da sala
   * @param {Object} updates - Dados para atualizar
   */
  updateRoom(roomId, updates) {
    const room = this.rooms.get(roomId)
    if (!room) return null
    
    Object.assign(room, updates)
    return room
  }

  /**
   * Adiciona um jogador à sala
   * @param {string} roomId - ID da sala
   * @param {Object} player - Dados do jogador
   */
  addPlayerToRoom(roomId, player) {
    const room = this.rooms.get(roomId)
    if (!room) return null
    
    room.players[player.id] = {
      id: player.id,
      name: player.name,
      color: player.color,
      position: player.position || { x: 0, y: 0, z: 0 },
      joinedAt: new Date().toISOString(),
      isMaster: player.isMaster || false,
      avatar: player.avatar || 'default'
    }
    
    return room
  }

  /**
   * Remove um jogador da sala
   * @param {string} roomId - ID da sala
   * @param {string} playerId - ID do jogador
   */
  removePlayerFromRoom(roomId, playerId) {
    const room = this.rooms.get(roomId)
    if (!room) return
    
    delete room.players[playerId]
  }

  /**
   * Atualiza a posição de um jogador
   * @param {string} roomId - ID da sala
   * @param {string} playerId - ID do jogador
   * @param {Object} position - Nova posição
   */
  updatePlayerPosition(roomId, playerId, position) {
    const room = this.rooms.get(roomId)
    if (!room || !room.players[playerId]) return
    
    room.players[playerId].position = position
  }

  /**
   * Adiciona um objeto ao mapa
   * @param {string} roomId - ID da sala
   * @param {Object} object - Objeto a adicionar
   */
  addMapObject(roomId, object) {
    const room = this.rooms.get(roomId)
    if (!room) return null
    
    const newObject = {
      id: object.id || generateUUID(),
      type: object.type,
      position: object.position || { x: 0, y: 0, z: 0 },
      rotation: object.rotation || { x: 0, y: 0, z: 0 },
      scale: object.scale || { x: 1, y: 1, z: 1 },
      visible: object.visible !== false,
      properties: object.properties || {},
      createdAt: new Date().toISOString()
    }
    
    room.map.entities.push(newObject)
    return newObject
  }

  /**
   * Remove um objeto do mapa
   * @param {string} roomId - ID da sala
   * @param {string} objectId - ID do objeto
   */
  removeMapObject(roomId, objectId) {
    const room = this.rooms.get(roomId)
    if (!room) return false
    
    const index = room.map.entities.findIndex(e => e.id === objectId)
    if (index !== -1) {
      room.map.entities.splice(index, 1)
      return true
    }
    return false
  }

  /**
   * Atualiza um objeto do mapa
   * @param {string} roomId - ID da sala
   * @param {string} objectId - ID do objeto
   * @param {Object} updates - Dados para atualizar
   */
  updateMapObject(roomId, objectId, updates) {
    const room = this.rooms.get(roomId)
    if (!room) return null
    
    const object = room.map.entities.find(e => e.id === objectId)
    if (!object) return null
    
    Object.assign(object, updates)
    return object
  }

  /**
   * Gera um código de convite único
   * @private
   * @returns {string}
   */
  _generateInviteCode() {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase()
    // Garante código único
    if (this.inviteCodes.has(code)) {
      return this._generateInviteCode()
    }
    return code
  }

  /**
   * Valida um código de convite
   * @param {string} inviteCode - Código a validar
   * @returns {boolean}
   */
  validateInviteCode(inviteCode) {
    return this.inviteCodes.has(inviteCode)
  }

  /**
   * Lista todas as salas (para o mestre)
   * @returns {Array}
   */
  listRooms() {
    return Array.from(this.rooms.values()).map(room => ({
      id: room.id,
      name: room.name,
      playerCount: Object.keys(room.players).length,
      maxPlayers: room.maxPlayers,
      createdAt: room.createdAt,
      isPublic: room.isPublic
    }))
  }

  /**
   * Salva o estado da sala no localStorage
   * @param {string} roomId - ID da sala
   */
  saveRoomState(roomId) {
    const room = this.rooms.get(roomId)
    if (!room) return
    
    try {
      localStorage.setItem(`room_${roomId}`, JSON.stringify(room))
    } catch (error) {
      console.error('Erro ao salvar sala:', error)
    }
  }

  /**
   * Carrega o estado da sala do localStorage
   * @param {string} roomId - ID da sala
   * @returns {Object|null}
   */
  loadRoomState(roomId) {
    try {
      const data = localStorage.getItem(`room_${roomId}`)
      if (data) {
        const room = JSON.parse(data)
        this.rooms.set(roomId, room)
        return room
      }
    } catch (error) {
      console.error('Erro ao carregar sala:', error)
    }
    return null
  }
}

export const roomService = new RoomService()
export default roomService