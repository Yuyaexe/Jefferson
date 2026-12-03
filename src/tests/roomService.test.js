import { describe, it, expect, beforeEach } from 'vitest'
import { roomService } from '../services/roomService'

// Testes do Room Service
describe('Room Service', () => {
  beforeEach(() => {
    // Limpa salas existentes
    roomService.rooms.clear()
    roomService.inviteCodes.clear()
  })

  it('deve criar uma nova sala', () => {
    const room = roomService.createRoom({
      name: 'Sala Teste',
      master: 'player-1'
    })
    
    expect(room).toBeDefined()
    expect(room.id).toBeDefined()
    expect(room.name).toBe('Sala Teste')
    expect(room.players).toEqual({})
  })

  it('deve gerar um código de convite único', () => {
    const room1 = roomService.createRoom({ name: 'Sala 1' })
    const room2 = roomService.createRoom({ name: 'Sala 2' })
    
    expect(room1.inviteCode).toBeDefined()
    expect(room2.inviteCode).toBeDefined()
    expect(room1.inviteCode).not.toBe(room2.inviteCode)
    expect(room1.inviteCode.length).toBe(6)
  })

  it('deve encontrar uma sala pelo código de convite', () => {
    const room = roomService.createRoom({ name: 'Sala Teste' })
    const found = roomService.findRoomByCode(room.inviteCode)
    
    expect(found).toBeDefined()
    expect(found.id).toBe(room.id)
  })

  it('deve validar um código de convite', () => {
    const room = roomService.createRoom({ name: 'Sala Teste' })
    
    expect(roomService.validateInviteCode(room.inviteCode)).toBe(true)
    expect(roomService.validateInviteCode('INVALID')).toBe(false)
  })

  it('deve adicionar um jogador à sala', () => {
    const room = roomService.createRoom({ name: 'Sala Teste' })
    const player = {
      id: 'player-1',
      name: 'Teste',
      color: '#ff0000'
    }
    
    roomService.addPlayerToRoom(room.id, player)
    const updatedRoom = roomService.rooms.get(room.id)
    
    expect(updatedRoom.players['player-1']).toBeDefined()
    expect(updatedRoom.players['player-1'].name).toBe('Teste')
  })

  it('deve remover um jogador da sala', () => {
    const room = roomService.createRoom({ name: 'Sala Teste' })
    roomService.addPlayerToRoom(room.id, { id: 'player-1', name: 'Teste', color: '#ff0000' })
    
    roomService.removePlayerFromRoom(room.id, 'player-1')
    const updatedRoom = roomService.rooms.get(room.id)
    
    expect(updatedRoom.players['player-1']).toBeUndefined()
  })

  it('deve adicionar um objeto ao mapa', () => {
    const room = roomService.createRoom({ name: 'Sala Teste' })
    const object = {
      type: 'wall',
      position: { x: 10, y: 0, z: 10 }
    }
    
    const added = roomService.addMapObject(room.id, object)
    const updatedRoom = roomService.rooms.get(room.id)
    
    expect(added.id).toBeDefined()
    expect(updatedRoom.map.entities.length).toBe(1)
  })

  it('deve remover um objeto do mapa', () => {
    const room = roomService.createRoom({ name: 'Sala Teste' })
    const object = roomService.addMapObject(room.id, { type: 'wall', position: { x: 0, y: 0, z: 0 } })
    
    const result = roomService.removeMapObject(room.id, object.id)
    const updatedRoom = roomService.rooms.get(room.id)
    
    expect(result).toBe(true)
    expect(updatedRoom.map.entities.length).toBe(0)
  })

  it('deve listar todas as salas', () => {
    roomService.createRoom({ name: 'Sala 1' })
    roomService.createRoom({ name: 'Sala 2' })
    roomService.createRoom({ name: 'Sala 3' })
    
    const rooms = roomService.listRooms()
    
    expect(rooms.length).toBe(3)
  })
})