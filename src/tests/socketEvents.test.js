import { describe, it, expect } from 'vitest'
import { SOCKET_EVENTS, LOCAL_SOCKET_EVENTS, COMMANDS } from '../config/game'
import { multiplayerService } from '../services/multiplayerService'
import { absoluteAssetUrl, extractAssetIdFromUrl } from '../services/assetService'

describe('Socket event contract', () => {
  it('expõe eventos canônicos alinhados ao servidor', () => {
    expect(SOCKET_EVENTS.ROOM_JOIN).toBe('join-room')
    expect(SOCKET_EVENTS.MAP_UPDATE).toBe('map-update')
    expect(SOCKET_EVENTS.MAP_UPDATED).toBe('map-updated')
    expect(SOCKET_EVENTS.PLAYERS_UPDATE).toBe('players-update')
    expect(SOCKET_EVENTS.PLAYER_ACTION).toBe('player-action')
    expect(SOCKET_EVENTS.CHAT_MESSAGE).toBe('chat-message')
    expect(SOCKET_EVENTS.ADD_OBJECT).toBe('add-object')
  })

  it('lista eventos locais que o store pode ouvir', () => {
    expect(LOCAL_SOCKET_EVENTS).toContain('room:state')
    expect(LOCAL_SOCKET_EVENTS).toContain('map:updated')
    expect(LOCAL_SOCKET_EVENTS).toContain('chat:message')
    expect(LOCAL_SOCKET_EVENTS).toContain('combat:updated')
  })

  it('comandos de chat conhecidos', () => {
    expect(COMMANDS.ROLL).toBe('/roll')
    expect(COMMANDS.ME).toBe('/me')
  })

  it('multiplayerService tem API de sync', () => {
    expect(typeof multiplayerService.joinRoom).toBe('function')
    expect(typeof multiplayerService.sendMapUpdate).toBe('function')
    expect(typeof multiplayerService.sendChat).toBe('function')
    expect(typeof multiplayerService.sendCombatSync).toBe('function')
    expect(typeof multiplayerService.addObject).toBe('function')
  })
})

describe('absoluteAssetUrl', () => {
  it('extrai id e monta URL absoluta', () => {
    expect(extractAssetIdFromUrl('/assets/abc-123')).toBe('abc-123')
    const url = absoluteAssetUrl('/assets/abc-123', 'abc-123')
    expect(url).toMatch(/\/assets\/abc-123$/)
    expect(url.startsWith('http')).toBe(true)
  })

  it('preserva blob:', () => {
    expect(absoluteAssetUrl('blob:http://localhost/x')).toBe('blob:http://localhost/x')
  })
})
