/**
 * Configurações do jogo
 */
export const GAME_CONFIG = {
  SERVER_URL: import.meta.env.VITE_SERVER_URL || 'http://localhost:4000',
  WS_URL: import.meta.env.VITE_WS_URL || 'http://localhost:4000',
  
  // Configurações do jogo
  GAME: {
    TILE_SIZE: 1,
    DEFAULT_MAP_SIZE: { width: 50, height: 50, depth: 10 },
    MAX_PLAYERS: 10,
    CAMERA_SPEED: 5,
    ZOOM_SPEED: 100,
    MOVE_SPEED: 10
  },
  
  // Configurações 3D
  RENDERER: {
    ANTIALIAS: true,
    ACCUMULATION_ALPHAPASS: true,
    AUTO_CLEAR_COLOR: false,
    CLEAR_COLOR: '#1a1a2e'
  },
  
  // Colisões
  COLLISION: {
    WALL_PADDING: 0.3,
    PLAYER_RADIUS: 0.4,
    OBJECT_PADDING: 0.1
  },
  
  // UI
  UI: {
    TOOLBAR_SIZE: 60,
    SIDEBAR_WIDTH: 300,
    CONTROL_BUTTON_SIZE: 40
  }
}

/**
 * Cores padrão para os jogadores
 */
export const PLAYER_COLORS = {
  RED: '#ff6b6b',
  BLUE: '#4dabf7',
  GREEN: '#51cf66',
  ORANGE: '#ffa94d',
  PURPLE: '#cc5de8',
  CYAN: '#339af0',
  PINK: '#f06595',
  YELLOW: '#ffd43b'
}

/**
 * Tipos de objetos no mapa
 */
export const OBJECT_TYPES = {
  DOOR: 'door',
  TOKEN: 'token',
  /** Modelo FBX auxiliar no mapa (prop) */
  PROP: 'prop',
  /** Fumaça colocável no mapa */
  FX_SMOKE: 'fx-smoke'
}

export const TOKEN_COLORS = Object.values(PLAYER_COLORS)

/**
 * Comandos de chat e utilitários
 */
export const COMMANDS = {
  ROLL: '/roll',
  NICK: '/nick',
  TEAM: '/team',
  ME: '/me',
  OOC: '/ooc'
}

/**
 * Eventos WebSocket
 */
export const SOCKET_EVENTS = {
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  PLAYER_JOIN: 'player-join',
  PLAYER_LEAVE: 'player-left',
  PLAYERS_UPDATE: 'players-update',
  ROOM_JOIN: 'join-room',
  ROOM_LEAVE: 'leave-room',
  MAP_UPDATE: 'map-update',
  MAP_UPDATED: 'map-updated',
  PLAYER_MOVE: 'player-move',
  OBJECT_ADDED: 'object-added',
  OBJECT_REMOVED: 'object-removed',
  OBJECT_MOVED: 'object-moved',
  PLAYER_ACTION: 'player-action',
  ROOM_STATE: 'room-state',
  CHAT_MESSAGE: 'chat-message',
  COMBAT_UPDATED: 'combat-updated',
  ATMOSPHERE_CUE: 'atmosphere-cue',
  SETTINGS_UPDATED: 'settings-updated',
  ADD_OBJECT: 'add-object',
  REMOVE_OBJECT: 'remove-object',
  MOVE_OBJECT: 'move-object',
  DISCONNECT_PLAYER: 'disconnect-player'
}

/** Eventos locais (window CustomEvent) espelhados pelo multiplayerService */
export const LOCAL_SOCKET_EVENTS = [
  'players:update',
  'player:joined',
  'player:left',
  'player:moved',
  'map:updated',
  'object:added',
  'object:removed',
  'object:moved',
  'player:action',
  'room:state',
  'chat:message',
  'combat:updated',
  'atmosphere:cue',
  'settings:updated',
  'error'
]

/**
 * Chaves de armazenamento local
 */
export const STORAGE_KEYS = {
  USER: 'rpg_maestro_user',
  ROOM: 'rpg_maestro_room',
  SETTINGS: 'rpg_maestro_settings',
  LAST_ROOM: 'rpg_maestro_last_room'
}

/**
 * Configurações de desempenho
 */
export const PERFORMANCE = {
  MAX_INSTANCED_OBJECTS: 1000,
  DEDICATED_RENDER_LIST: true,
  FRUSTUM_CULLING: true,
  OPTIMIZE_INSTANCES: true
}