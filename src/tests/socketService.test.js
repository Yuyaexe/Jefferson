import { describe, it, expect, vi, beforeEach } from 'vitest'
import { multiplayerService } from '../services/multiplayerService'

// Testes do serviço multiplayer
describe('Multiplayer Service', () => {
  beforeEach(() => {
    // Reset do serviço
    multiplayerService.isConnected = false
    multiplayerService.socket = null
  })

  it('deve retornar false quando não conectado', () => {
    expect(multiplayerService.getConnectionStatus()).toBe(false)
  })

  it('deve ter métodos de conexão definidos', () => {
    expect(typeof multiplayerService.connect).toBe('function')
    expect(typeof multiplayerService.disconnect).toBe('function')
    expect(typeof multiplayerService.joinRoom).toBe('function')
    expect(typeof multiplayerService.sendAction).toBe('function')
  })

  it('deve inicializar com estado de reconexão', () => {
    expect(multiplayerService.maxReconnectAttempts).toBe(5)
    expect(multiplayerService.reconnectAttempts).toBe(0)
  })

  it('deve ter métodos para enviar ações', () => {
    const methods = [
      'sendPositionUpdate',
      'sendAction',
      'sendMapUpdate',
      'addObject',
      'removeObject',
      'moveObject'
    ]
    
    methods.forEach(method => {
      expect(typeof multiplayerService[method]).toBe('function')
    })
  })
})