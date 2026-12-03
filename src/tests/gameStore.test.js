import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore } from '../stores/gameStore'

// Testes do store de jogo
describe('Game Store', () => {
  beforeEach(() => {
    useGameStore.getState().reset()
  })

  it('deve criar um novo jogo com sucesso', () => {
    const connect = useGameStore.getState().connect
    expect(connect).toBeDefined()
  })

  it('deve criar uma sala', () => {
    const createRoom = useGameStore.getState().createRoom
    const room = createRoom({
      name: 'Sala de Teste',
      master: 'test-player-1'
    })
    
    expect(room).toBeDefined()
    expect(room.name).toBe('Sala de Teste')
  })

  it('deve adicionar um jogador', () => {
    const addPlayer = useGameStore.getState().addPlayer
    addPlayer({ id: 'player-1', name: 'Teste', color: '#ff0000' })
    
    const players = useGameStore.getState().players
    expect(players['player-1']).toBeDefined()
    expect(players['player-1'].name).toBe('Teste')
  })

  it('deve remover um jogador', () => {
    const addPlayer = useGameStore.getState().addPlayer
    const removePlayer = useGameStore.getState().removePlayer
    
    addPlayer({ id: 'player-1', name: 'Teste', color: '#ff0000' })
    removePlayer('player-1')
    
    const players = useGameStore.getState().players
    expect(players['player-1']).toBeUndefined()
  })

  it('deve atualizar a posição de um jogador', () => {
    const addPlayer = useGameStore.getState().addPlayer
    const updatePlayerPosition = useGameStore.getState().updatePlayerPosition
    
    addPlayer({ id: 'player-1', name: 'Teste', color: '#ff0000' })
    updatePlayerPosition('player-1', { x: 10, y: 0, z: 10 })
    
    const players = useGameStore.getState().players
    expect(players['player-1'].position.x).toBe(10)
    expect(players['player-1'].position.z).toBe(10)
  })
})