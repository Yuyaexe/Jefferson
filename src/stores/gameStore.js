import { create } from 'zustand'
import { createJSONStorage, devtools, persist } from 'zustand/middleware'
import { multiplayerService } from '../services/multiplayerService'
import { roomService } from '../services/roomService'
import { sceneSaveService } from '../services/sceneSaveService'
import {
  hydrateEnvironment,
  hydrateObjects,
  revokeAssetUrl
} from '../services/assetService'
import { OBJECT_TYPES, PLAYER_COLORS, TOKEN_COLORS } from '../config/game'
import {
  applyActiveSprite,
  collectSpriteUrls,
  createSpriteVariant,
  ensureSpriteVariants,
  stripSpriteUrls
} from '../utils/spriteVariants'
import { cameraPoseRef } from '../utils/cameraPoseRef'

const DEFAULT_ENVIRONMENT = {
  format: 'fbx',
  name: '',
  assetId: null,
  objectUrl: null,
  scale: 0.01,
  position: { x: 0, y: 0, z: 0 },
  rotationY: 0
}

export const DEFAULT_ATMOSPHERE = {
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
  /** 0 = noite legível · 1 = bem escura */
  nightDarkness: 0.35,
  /** Intensidade da “lua” (luz direcional à noite) */
  moonIntensity: 0.55,
  skyPreset: null,
  presetTick: 0
}

function stripEnvironmentUrls(room) {
  if (!room?.map?.environment) return room
  return {
    ...room,
    map: {
      ...room.map,
      environment: {
        ...room.map.environment,
        objectUrl: null
      }
    }
  }
}

function stripTokenImageUrls(objects) {
  if (!Array.isArray(objects)) return objects
  return objects.map((obj) => {
    if (!obj?.properties) return obj
    return {
      ...obj,
      properties: {
        ...stripSpriteUrls(obj.properties),
        objectUrl: null
      }
    }
  })
}

function stripRoomTokenImages(room) {
  if (!room?.map?.entities) return stripEnvironmentUrls(room)
  const strippedEnv = stripEnvironmentUrls(room)
  return {
    ...strippedEnv,
    map: {
      ...strippedEnv.map,
      entities: stripTokenImageUrls(strippedEnv.map.entities)
    }
  }
}

const memoryStore = new Map()

const fallbackStorage = {
  getItem: (key) => (memoryStore.has(key) ? memoryStore.get(key) : null),
  setItem: (key, value) => {
    memoryStore.set(key, String(value))
  },
  removeItem: (key) => {
    memoryStore.delete(key)
  }
}

function resolveStorage() {
  try {
    const storage = globalThis.localStorage
    if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
      return storage
    }
  } catch {
    // localStorage indisponível neste ambiente
  }
  return fallbackStorage
}

/**
 * Store principal do jogo usando Zustand
 */
export const useGameStore = create(
  devtools(
    persist(
      (set, get) => ({
        // Estado da sala
        currentRoom: null,
        rooms: [],
        
        // Estado dos jogadores
        players: {},
        currentPlayer: null,
        connectedPlayers: [],
        
        // Estado do mapa
        mapData: null,
        objects: [],

        /** Pastas da biblioteca de tokens */
        tokenFolders: [
          { id: 'folder-npcs', name: 'NPCs', parentId: null },
          { id: 'folder-players', name: 'Players', parentId: null },
          { id: 'folder-criaturas', name: 'Criaturas', parentId: null },
          { id: 'folder-animais', name: 'Animais', parentId: null }
        ],
        
        // UI
        ui: {
          showEditor: false,
          showPlayerList: false,
          showChat: true,
          selectedTool: 'select',
          selectedTokenId: null,
          placeTokenMode: false,
          /** Clique no chão para o token andar até o ponto */
          walkTokenMode: false,
          /** Destino ativo: { tokenId, x, z } | null */
          tokenWalk: null,
          /** Timestamp (performance.now) até o qual o click não pede pointer-lock */
          suppressCameraLockUntil: 0,
          tokenDragging: false,
          /** Modo do gizmo 3D: translate | rotate | scale */
          transformMode: 'translate',
          /** Pedido de teleporte da câmera (tick força reaplicação) */
          cameraGoTo: null,
          /** Overlay de interação (documento / ficha) */
          activeInteraction: null,
          /** Bloqueia reabrir interação logo após fechar (evita deadlock) */
          suppressInteractUntil: 0,
          /** Objeto sob o mirino (porta / papel) — id ou null */
          focusedInteractId: null,
          /** Id da porta sendo arrastada (abertura parcial) | false */
          doorDragging: false,
          /** Tamanho do painel lateral (px) */
          toolsPanelSize: { width: 340, height: 520 },
          /** Visibilidade das camadas do mapa */
          layers: {
            environment: true,
            tokens: true,
            objects: true
          }
        },
        
        // Conexão
        connection: {
          isConnected: false,
          isConnecting: false,
          error: null
        },

        /**
         * Conecta ao servidor multiplayer
         */
        connect: async (token, playerName, options = {}) => {
          set(state => ({ 
            connection: { ...state.connection, isConnecting: true } 
          }))

          let connected = false
          let errorMessage = null
          try {
            connected = await multiplayerService.connect(token, playerName)
          } catch (error) {
            connected = false
            errorMessage = error?.message || 'Servidor indisponível. Jogo local.'
          }

          const colors = Object.values(PLAYER_COLORS)
          const color = colors[Math.floor(Math.random() * colors.length)]

          const player = {
            id: crypto.randomUUID(),
            name: playerName,
            color,
            position: { x: 0, y: 0, z: 0 },
            isMaster: options.isMaster ?? false,
            connected
          }

          set({
            currentPlayer: player,
            players: { [player.id]: player },
            connection: {
              isConnected: connected,
              isConnecting: false,
              error: connected ? null : errorMessage
            }
          })

          return true
        },

        /**
         * Desconecta do servidor
         */
        disconnect: () => {
          multiplayerService.disconnect()
          set({
            players: {},
            currentPlayer: null,
            connection: {
              isConnected: false,
              isConnecting: false,
              error: null
            }
          })
        },

        /**
         * Cria ou carrega uma sala
         */
        createRoom: (roomData) => {
          const { currentPlayer, players } = get()
          const playerId = currentPlayer?.id

          // Ensure player exists in store's players object
          if (currentPlayer && !players[currentPlayer.id]) {
            set(state => ({
              players: { ...state.players, [currentPlayer.id]: currentPlayer }
            }))
          }

          // Create room via roomService
          const room = roomService.createRoom({
            name: roomData.name,
            master: playerId,
            map: roomData.map || {
              size: { width: 50, height: 50 },
              floorColor: '#3a3a4a',
              doors: [],
              entities: []
            },
            isPublic: roomData.isPublic,
            maxPlayers: roomData.maxPlayers
          })

          // Add master player to room
          if (currentPlayer) {
            roomService.addPlayerToRoom(room.id, {
              ...currentPlayer,
              position: { x: 0, y: 0, z: 0 },
              isMaster: true
            })
          }

          // Get updated players from roomService
          const roomPlayers = roomService.rooms.get(room.id)?.players || {}
          const finalPlayers = { ...players, ...roomPlayers }
          const entities = room.map?.entities || []

          set({ 
            currentRoom: room,
            players: finalPlayers,
            objects: entities
          })
          
          multiplayerService.joinRoom(room.id)
          return room
        },

        /**
         * Entra em uma sala existente
         */
        joinRoom: (roomIdOrCode) => {
          const code = String(roomIdOrCode || '').toUpperCase()
          const room = roomService.rooms.get(roomIdOrCode)
            || roomService.findRoomByCode(code)
            || roomService.loadRoomState(roomIdOrCode)
          if (room) {
            const { currentPlayer, players } = get()
            
            // Add current player to the room
            if (currentPlayer?.id && !room.players[currentPlayer.id]) {
              roomService.addPlayerToRoom(room.id, {
                ...currentPlayer,
                position: { x: 0, y: 0, z: 0 },
                isMaster: false
              })
            }
            
            // Merge room players with store players
            const roomPlayers = room.players || {}
            const updatedPlayers = { ...players, ...roomPlayers }
            const entities = room.map?.entities || []
            
            set({ 
              currentRoom: room,
              players: updatedPlayers,
              objects: entities,
              currentPlayer: { ...currentPlayer, isMaster: false }
            })
            
            multiplayerService.joinRoom(room.id)
            return room
          }
          return null
        },

        /**
         * Retorna o código de convite da sala
         */
        generateInvite: (roomId) => {
          const current = get().currentRoom
          const room = (current && current.id === roomId)
            ? current
            : roomService.rooms.get(roomId)
          return room?.inviteCode || null
        },

        /**
         * Sai da sala atual
         */
        leaveRoom: () => {
          const { currentRoom } = get()
          if (currentRoom) {
            multiplayerService.leaveRoom()
            roomService.saveRoomState(currentRoom.id)
          }
          set({ currentRoom: null, players: {}, objects: [] })
        },

        /**
         * Atualiza os dados da sala
         */
        updateRoom: (updates) => {
          set(state => ({
            currentRoom: state.currentRoom ? { 
              ...state.currentRoom, 
              ...updates 
            } : null
          }))
        },

        /**
         * Define o ambiente 3D (FBX) da sala atual
         */
        setRoomEnvironment: (environment) => {
          const prevUrl = get().currentRoom?.map?.environment?.objectUrl
          const nextUrl = environment?.objectUrl
          // Só revoga quando um novo arquivo substitui o anterior
          if (nextUrl && prevUrl && prevUrl !== nextUrl) {
            revokeAssetUrl(prevUrl)
          }

          set(state => {
            if (!state.currentRoom) return state
            const nextEnv = {
              ...DEFAULT_ENVIRONMENT,
              ...state.currentRoom.map?.environment,
              ...environment
            }
            return {
              currentRoom: {
                ...state.currentRoom,
                map: {
                  ...state.currentRoom.map,
                  environment: nextEnv
                }
              }
            }
          })
        },

        /**
         * Remove o ambiente 3D da sala atual
         */
        clearRoomEnvironment: () => {
          const prevUrl = get().currentRoom?.map?.environment?.objectUrl
          if (prevUrl) revokeAssetUrl(prevUrl)

          set(state => {
            if (!state.currentRoom) return state
            return {
              currentRoom: {
                ...state.currentRoom,
                map: {
                  ...state.currentRoom.map,
                  environment: null
                }
              }
            }
          })
        },

        /**
         * Atualiza a atmosfera da sala atual (luz, clima, névoa, aurora)
         */
        setRoomAtmosphere: (atmosphere) => {
          set(state => {
            if (!state.currentRoom) return state
            const nextAtmosphere = {
              ...DEFAULT_ATMOSPHERE,
              ...state.currentRoom.map?.atmosphere,
              ...atmosphere
            }
            return {
              currentRoom: {
                ...state.currentRoom,
                map: {
                  ...state.currentRoom.map,
                  atmosphere: nextAtmosphere
                }
              }
            }
          })
        },

        /**
         * Adiciona um jogador
         */
        addPlayer: (player) => {
          set(state => ({
            players: {
              ...state.players,
              [player.id]: player
            }
          }))
        },

        /**
         * Remove um jogador
         */
        removePlayer: (playerId) => {
          set(state => {
            const newPlayers = { ...state.players }
            delete newPlayers[playerId]
            return { players: newPlayers }
          })
        },

        /**
         * Atualiza a posição de um jogador
         */
        updatePlayerPosition: (playerId, position) => {
          const roomId = get().currentRoom?.id
          if (roomId) {
            roomService.updatePlayerPosition(roomId, playerId, position)
          }

          set(state => {
            const existing = state.players[playerId]
            if (!existing) return state
            const nextPlayer = { ...existing, position }
            return {
              players: {
                ...state.players,
                [playerId]: nextPlayer
              },
              currentPlayer:
                state.currentPlayer?.id === playerId
                  ? { ...state.currentPlayer, position }
                  : state.currentPlayer
            }
          })
        },

        /**
         * Define a cor do jogador (lista + marcador de seleção no mapa)
         */
        setPlayerColor: (playerId, color) => {
          if (!playerId || !color) return
          set((state) => {
            const existing = state.players[playerId]
            if (!existing) return state
            const nextPlayer = { ...existing, color }
            return {
              players: {
                ...state.players,
                [playerId]: nextPlayer
              },
              currentPlayer:
                state.currentPlayer?.id === playerId
                  ? { ...state.currentPlayer, color }
                  : state.currentPlayer
            }
          })
        },

        /**
         * Cria um NPC com imagem (token) — jogadores não usam isso
         */
        addToken: ({
          name,
          color,
          position,
          imageUrl,
          imageName,
          imageMime = null,
          imageAssetId = null,
          folderId = null
        } = {}) => {
          const colors = TOKEN_COLORS
          const used = (get().objects || [])
            .filter((o) => o.type === OBJECT_TYPES.TOKEN)
            .length
          const firstVariant = createSpriteVariant({
            label: 'Padrão',
            imageUrl: imageUrl || null,
            imageName: imageName || null,
            imageMime: imageMime || null,
            imageAssetId: imageAssetId || null
          })
          const token = {
            id: crypto.randomUUID(),
            type: OBJECT_TYPES.TOKEN,
            position: position || { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            scale: { x: 1, y: 1, z: 1 },
            visible: true,
            properties: {
              name: (name || `NPC ${used + 1}`).trim(),
              color: color || colors[used % colors.length],
              kind: 'npc',
              imageUrl: firstVariant.imageUrl,
              imageName: firstVariant.imageName,
              imageMime: firstVariant.imageMime,
              imageAssetId: firstVariant.imageAssetId,
              folderId: folderId || null,
              spriteVariants: [firstVariant],
              activeSpriteId: firstVariant.id,
              activeEnables: null
            }
          }

          get().addObject(token)
          set((state) => ({
            ui: {
              ...state.ui,
              selectedTokenId: token.id,
              placeTokenMode: true,
              selectedTool: 'token'
            }
          }))
          return token
        },

        /**
         * Adiciona um modelo 3D (prop FBX) na cena.
         */
        addProp: ({
          name,
          position,
          rotation,
          scale,
          assetId,
          objectUrl,
          format = 'fbx',
          interactive = false,
          interaction = null,
          grounded = true,
          openEditor = true
        } = {}) => {
          if (!assetId && !objectUrl) return null
          const used = (get().objects || []).filter((o) => o.type === OBJECT_TYPES.PROP).length
          const uniform = Number(scale?.x ?? scale) || 0.01
          const prop = {
            id: crypto.randomUUID(),
            type: OBJECT_TYPES.PROP,
            position: position || { x: 0, y: 0, z: 0 },
            rotation: rotation || { x: 0, y: 0, z: 0 },
            scale: { x: uniform, y: uniform, z: uniform },
            visible: true,
            properties: {
              name: (name || `Modelo ${used + 1}`).trim(),
              kind: 'prop',
              format,
              /** Como token: move só no XZ; Y fica travado */
              grounded: grounded !== false,
              assetId: assetId || null,
              objectUrl: objectUrl || null,
              interactive: Boolean(interactive || interaction),
              interaction: interaction || null
            }
          }
          get().addObject(prop)
          set((state) => ({
            ui: {
              ...state.ui,
              showEditor: openEditor ? true : state.ui.showEditor,
              selectedTokenId: prop.id,
              placeTokenMode: false,
              transformMode: state.ui.transformMode || 'translate',
              selectedTool: 'select'
            }
          }))
          return prop
        },

        /**
         * Coloca o demo paper_and_tablet com a ficha Zuzu.
         */
        addZuzuPaperProp: (position = { x: 0, y: 0.02, z: 0 }) => {
          return get().addProp({
            name: 'paper_and_tablet',
            objectUrl: '/models/paper_and_tablet/paper_and_tablet.fbx',
            scale: 0.04,
            position,
            grounded: true,
            interactive: true,
            interaction: {
              type: 'document',
              title: 'Ficha — Zuzu',
              pages: [
                '/interactions/zuzu/zuzu_ficha_p1.png',
                '/interactions/zuzu/zuzu_ficha_p2.png'
              ]
            }
          })
        },

        /**
         * Porta procedural de teste (mesmo fluxo interativo do papel).
         */
        addTestDoor: (position = { x: 0, y: 0, z: -2 }) => {
          const used = (get().objects || []).filter((o) => o.type === OBJECT_TYPES.DOOR).length
          const door = {
            id: crypto.randomUUID(),
            type: OBJECT_TYPES.DOOR,
            position: {
              x: position?.x ?? 0,
              y: position?.y ?? 0,
              z: position?.z ?? -2
            },
            rotation: { x: 0, y: 0, z: 0 },
            scale: { x: 1, y: 1, z: 1 },
            visible: true,
            properties: {
              name: used ? `Porta ${used + 1}` : 'Porta (teste)',
              kind: 'door',
              interactive: true,
              interaction: { type: 'door' },
              open: false,
              openAmount: 0,
              openAngle: Math.PI * 0.92,
              hinge: 'left',
              width: 1.1,
              height: 2.2,
              thickness: 0.08,
              color: '#6b4f3a',
              frameColor: '#3d2e24'
            }
          }
          get().addObject(door)
          set((state) => ({
            ui: {
              ...state.ui,
              showEditor: true,
              selectedTokenId: door.id,
              placeTokenMode: false,
              transformMode: state.ui.transformMode || 'translate',
              selectedTool: 'select'
            }
          }))
          return door
        },

        /**
         * Quantidade de abertura da porta (0 = fechada, 1 = aberta no openAngle).
         */
        setDoorOpenAmount: (objectId, amount) => {
          if (!objectId) return null
          const obj = (get().objects || []).find((o) => o.id === objectId)
          if (!obj || obj.type !== OBJECT_TYPES.DOOR) return null
          const openAmount = Math.min(1, Math.max(0, Number(amount) || 0))
          const open = openAmount > 0.02
          if (
            Math.abs((Number(obj.properties?.openAmount) || (obj.properties?.open ? 1 : 0)) - openAmount) < 0.0005 &&
            Boolean(obj.properties?.open) === open
          ) {
            return obj
          }
          return get().updateObject(objectId, {
            properties: {
              ...obj.properties,
              openAmount,
              open,
              interactive: true,
              interaction: { type: 'door', ...(obj.properties?.interaction || {}) }
            }
          })
        },

        setDoorDragging: (objectIdOrFalse) => {
          const next = objectIdOrFalse || false
          set((state) => {
            if (state.ui.doorDragging === next) return state
            return {
              ui: {
                ...state.ui,
                doorDragging: next
              }
            }
          })
        },

        /**
         * Abre/fecha uma porta do mapa (0 ↔ 1).
         */
        toggleDoor: (objectId) => {
          if (!objectId) return null
          const obj = (get().objects || []).find((o) => o.id === objectId)
          if (!obj || obj.type !== OBJECT_TYPES.DOOR) return null
          const current =
            Number.isFinite(obj.properties?.openAmount)
              ? Number(obj.properties.openAmount)
              : obj.properties?.open
                ? 1
                : 0
          const openAmount = current > 0.45 ? 0 : 1
          return get().setDoorOpenAmount(objectId, openAmount)
        },

        setFocusedInteract: (objectId) => {
          set((state) => {
            const next = objectId || null
            if (state.ui.focusedInteractId === next) return state
            return {
              ui: {
                ...state.ui,
                focusedInteractId: next
              }
            }
          })
        },

        /**
         * Interage com o objeto focado (porta / documento).
         */
        interactWithObject: (objectId, origin = null) => {
          if (!objectId) return
          const obj = (get().objects || []).find((o) => o.id === objectId)
          if (!obj) return
          const type =
            obj.properties?.interaction?.type ||
            (obj.type === OBJECT_TYPES.DOOR ? 'door' : null)
          const looksLikePaper = /paper[_\s-]?and[_\s-]?tablet/i.test(
            obj.properties?.name || ''
          )

          if (type === 'door' || obj.type === OBJECT_TYPES.DOOR) {
            get().toggleDoor(objectId)
            set((state) => ({
              ui: {
                ...state.ui,
                suppressCameraLockUntil: performance.now() + 250
              }
            }))
            return
          }

          if (
            type === 'document' ||
            looksLikePaper ||
            obj.properties?.interactive ||
            obj.properties?.interaction
          ) {
            get().openInteraction(objectId, origin)
          }
        },

        /**
         * Cria pasta na biblioteca de tokens
         */
        addTokenFolder: ({ name, parentId = null } = {}) => {
          const folders = get().tokenFolders || []
          const folder = {
            id: crypto.randomUUID(),
            name: (name || `Pasta ${folders.length + 1}`).trim(),
            parentId: parentId || null
          }
          set({ tokenFolders: [...folders, folder] })
          return folder
        },

        renameTokenFolder: (folderId, name) => {
          const nextName = String(name || '').trim()
          if (!folderId || !nextName) return
          set((state) => ({
            tokenFolders: (state.tokenFolders || []).map((f) =>
              f.id === folderId ? { ...f, name: nextName } : f
            )
          }))
        },

        /**
         * Remove pasta; tokens e subpastas sobem para o parent
         */
        removeTokenFolder: (folderId) => {
          if (!folderId) return
          const folders = get().tokenFolders || []
          const target = folders.find((f) => f.id === folderId)
          if (!target) return
          const parentId = target.parentId || null

          set((state) => ({
            tokenFolders: (state.tokenFolders || [])
              .filter((f) => f.id !== folderId)
              .map((f) => (f.parentId === folderId ? { ...f, parentId } : f))
          }))

          const tokens = (get().objects || []).filter(
            (o) => o.type === OBJECT_TYPES.TOKEN && o.properties?.folderId === folderId
          )
          tokens.forEach((token) => {
            get().updateObject(token.id, {
              properties: {
                ...token.properties,
                folderId: parentId
              }
            })
          })
        },

        moveTokenToFolder: (tokenId, folderId) => {
          const obj = (get().objects || []).find((o) => o.id === tokenId)
          if (!obj) return null
          return get().updateObject(tokenId, {
            properties: {
              ...obj.properties,
              folderId: folderId || null
            }
          })
        },

        setToolsPanelSize: ({ width, height } = {}) => {
          set((state) => ({
            ui: {
              ...state.ui,
              toolsPanelSize: {
                width: Math.max(280, Math.min(720, Number(width) || state.ui.toolsPanelSize?.width || 340)),
                height: Math.max(320, Math.min(860, Number(height) || state.ui.toolsPanelSize?.height || 520))
              }
            }
          }))
        },

        /**
         * Define/troca a imagem da variante ativa de um NPC
         */
        setTokenImage: (tokenId, { imageUrl, imageName, imageMime, imageAssetId } = {}) => {
          const obj = (get().objects || []).find((o) => o.id === tokenId)
          if (!obj) return null

          const props = ensureSpriteVariants(obj.properties || {})
          const variants = [...(props.spriteVariants || [])]
          const activeId = props.activeSpriteId || variants[0]?.id
          const index = Math.max(0, variants.findIndex((v) => v.id === activeId))
          const prevUrls = new Set(collectSpriteUrls(props))

          const nextImageAssetId =
            imageAssetId !== undefined
              ? imageAssetId || null
              : variants[index]?.imageAssetId || props.imageAssetId || null

          if (!variants.length) {
            variants.push(
              createSpriteVariant({
                label: 'Padrão',
                imageUrl,
                imageName,
                imageMime,
                imageAssetId: nextImageAssetId
              })
            )
          } else {
            variants[index] = {
              ...variants[index],
              imageUrl: imageUrl || null,
              imageName: imageName || null,
              imageMime: imageMime || null,
              imageAssetId: nextImageAssetId
            }
          }

          const nextProps = applyActiveSprite(
            { ...props, spriteVariants: variants },
            variants[index].id
          )

          const stillUsed = new Set(collectSpriteUrls(nextProps))
          for (const url of prevUrls) {
            if (url && url !== imageUrl && !stillUsed.has(url)) {
              revokeAssetUrl(url)
            }
          }

          return get().updateObject(tokenId, { properties: nextProps })
        },

        /**
         * Adiciona uma pose/skin ao NPC e opcionalmente já ativa.
         */
        addTokenSpriteVariant: (
          tokenId,
          { label, imageUrl, imageName, imageMime, imageAssetId, enables, activate = true } = {}
        ) => {
          const obj = (get().objects || []).find((o) => o.id === tokenId)
          if (!obj || !imageUrl) return null

          const props = ensureSpriteVariants(obj.properties || {})
          const variant = createSpriteVariant({
            label: label || `Sprite ${(props.spriteVariants?.length || 0) + 1}`,
            imageUrl,
            imageName,
            imageMime,
            imageAssetId,
            enables
          })
          const variants = [...(props.spriteVariants || []), variant]
          const nextProps = applyActiveSprite(
            { ...props, spriteVariants: variants },
            activate ? variant.id : props.activeSpriteId
          )
          get().updateObject(tokenId, { properties: nextProps })
          return variant
        },

        /**
         * Ativa uma variante de sprite (troca a imagem e o flag enables).
         */
        setActiveTokenSprite: (tokenId, variantId) => {
          const obj = (get().objects || []).find((o) => o.id === tokenId)
          if (!obj || !variantId) return null
          const props = ensureSpriteVariants(obj.properties || {})
          if (!(props.spriteVariants || []).some((v) => v.id === variantId)) return null
          return get().updateObject(tokenId, {
            properties: applyActiveSprite(props, variantId)
          })
        },

        /**
         * Roleta: avança/volta entre sprites do NPC.
         * @param {string} tokenId
         * @param {1|-1} direction
         */
        cycleTokenSprite: (tokenId, direction = 1) => {
          const obj = (get().objects || []).find((o) => o.id === tokenId)
          if (!obj) return null
          const props = ensureSpriteVariants(obj.properties || {})
          const variants = props.spriteVariants || []
          if (variants.length < 2) return null

          const currentIndex = Math.max(
            0,
            variants.findIndex((v) => v.id === props.activeSpriteId)
          )
          const step = direction < 0 ? -1 : 1
          const nextIndex = (currentIndex + step + variants.length) % variants.length
          return get().setActiveTokenSprite(tokenId, variants[nextIndex].id)
        },

        /**
         * Renomeia / define o que a variante ativa (ou id) habilita.
         */
        updateTokenSpriteMeta: (tokenId, { variantId, label, enables } = {}) => {
          const obj = (get().objects || []).find((o) => o.id === tokenId)
          if (!obj) return null
          const props = ensureSpriteVariants(obj.properties || {})
          const targetId = variantId || props.activeSpriteId
          const variants = (props.spriteVariants || []).map((v) => {
            if (v.id !== targetId) return v
            const next = { ...v }
            if (label !== undefined) {
              next.label = String(label || '').trim() || v.label
            }
            if (enables !== undefined) {
              next.enables =
                enables != null && String(enables).trim() ? String(enables).trim() : null
            }
            return next
          })
          const nextProps = applyActiveSprite({ ...props, spriteVariants: variants }, targetId)
          return get().updateObject(tokenId, { properties: nextProps })
        },

        /**
         * Remove uma variante (mantém pelo menos uma).
         */
        removeTokenSpriteVariant: (tokenId, variantId) => {
          const obj = (get().objects || []).find((o) => o.id === tokenId)
          if (!obj || !variantId) return null
          const props = ensureSpriteVariants(obj.properties || {})
          const variants = props.spriteVariants || []
          if (variants.length <= 1) return null

          const removed = variants.find((v) => v.id === variantId)
          const remaining = variants.filter((v) => v.id !== variantId)
          const nextActive =
            props.activeSpriteId === variantId ? remaining[0].id : props.activeSpriteId
          const nextProps = applyActiveSprite(
            { ...props, spriteVariants: remaining },
            nextActive
          )

          const stillUsed = new Set(collectSpriteUrls(nextProps))
          if (removed?.imageUrl && !stillUsed.has(removed.imageUrl)) {
            revokeAssetUrl(removed.imageUrl)
          }

          return get().updateObject(tokenId, { properties: nextProps })
        },

        /**
         * Atualiza posição de um token/entidade
         */
        moveToken: (tokenId, position) => {
          get().updateObject(tokenId, { position })
        },

        /**
         * Define o tamanho uniforme do token (standee).
         * @param {string} tokenId
         * @param {number} scale
         */
        setTokenScale: (tokenId, scale) => {
          const next = Math.min(5, Math.max(0.2, Number(scale) || 1))
          get().updateObject(tokenId, {
            scale: { x: next, y: next, z: next }
          })
        },

        /**
         * Multiplica o tamanho do token (ex.: 1.1 aumenta ~10%).
         * @param {string} tokenId
         * @param {number} factor
         */
        nudgeTokenScale: (tokenId, factor) => {
          const obj = (get().objects || []).find((o) => o.id === tokenId)
          if (!obj) return null
          const current = Number(obj.scale?.x) || 1
          const mul = Number(factor)
          if (!Number.isFinite(mul) || mul <= 0) return null
          return get().setTokenScale(tokenId, current * mul)
        },

        /**
         * Cancela caminhada automática do token
         */
        clearTokenWalk: () => {
          set((state) => {
            if (!state.ui?.tokenWalk) return state
            return { ui: { ...state.ui, tokenWalk: null } }
          })
        },

        /**
         * Liga/desliga modo “clique para andar”
         */
        setWalkTokenMode: (enabled) => {
          const on = Boolean(enabled)
          set((state) => ({
            ui: {
              ...state.ui,
              walkTokenMode: on,
              placeTokenMode: on ? false : state.ui.placeTokenMode,
              tokenWalk: on ? state.ui.tokenWalk : null,
              selectedTool:
                on || state.ui.placeTokenMode ? 'token' : 'select'
            }
          }))
        },

        /**
         * Marca destino e inicia caminhada suave até o ponto
         */
        startTokenWalk: (tokenId, position) => {
          if (!tokenId || String(tokenId).startsWith('player:') || tokenId === 'environment') {
            return
          }
          if (!position || typeof position.x !== 'number' || typeof position.z !== 'number') {
            return
          }
          set((state) => ({
            ui: {
              ...state.ui,
              selectedTokenId: tokenId,
              walkTokenMode: false,
              placeTokenMode: false,
              tokenWalk: {
                tokenId,
                x: position.x,
                z: position.z
              }
            }
          }))
        },

        /**
         * Seleciona um token, o ambiente ('environment') ou null.
         * Ao selecionar no mapa, suprime pointer-lock do mesmo clique.
         */
        selectToken: (tokenId) => {
          const isEnv = tokenId === 'environment'
          if (tokenId && typeof document !== 'undefined' && document.pointerLockElement) {
            document.exitPointerLock?.()
          }
          set((state) => {
            const walk = state.ui?.tokenWalk
            const clearWalk =
              !tokenId || isEnv || (walk && walk.tokenId !== tokenId)
            const now =
              typeof performance !== 'undefined' ? performance.now() : Date.now()
            return {
              ui: {
                ...state.ui,
                selectedTokenId: tokenId,
                // Evita que o click do token peça pointer-lock na hora
                suppressCameraLockUntil: tokenId ? now + 450 : state.ui.suppressCameraLockUntil,
                placeTokenMode: tokenId && !isEnv ? state.ui.placeTokenMode : false,
                walkTokenMode: tokenId && !isEnv ? state.ui.walkTokenMode : false,
                tokenWalk: clearWalk ? null : walk,
                selectedTool:
                  tokenId &&
                  !isEnv &&
                  (state.ui.placeTokenMode || state.ui.walkTokenMode)
                    ? 'token'
                    : 'select'
              }
            }
          })
        },

        /**
         * Define o modo do gizmo (mover / rotacionar / escalar)
         * @param {'translate'|'rotate'|'scale'} mode
         */
        setTransformMode: (mode) => {
          const allowed = ['translate', 'rotate', 'scale']
          if (!allowed.includes(mode)) return
          set((state) => ({
            ui: { ...state.ui, transformMode: mode }
          }))
        },

        /**
         * Liga/desliga modo de colocar token no clique
         */
        setPlaceTokenMode: (enabled) => {
          const on = Boolean(enabled)
          set((state) => ({
            ui: {
              ...state.ui,
              placeTokenMode: on,
              walkTokenMode: on ? false : state.ui.walkTokenMode,
              selectedTool: on || state.ui.walkTokenMode ? 'token' : 'select'
            }
          }))
        },

        /**
         * Indica se um token está sendo arrastado (bloqueia OrbitControls)
         */
        setTokenDragging: (dragging) => {
          const on = Boolean(dragging)
          set((state) => ({
            ui: {
              ...state.ui,
              tokenDragging: on,
              // Arrastar cancela caminhada automática
              tokenWalk: on ? null : state.ui.tokenWalk
            }
          }))
        },

        /**
         * Teleporta a câmera para uma posição (1ª pessoa).
         * @param {{ x:number, y?:number, z:number }} position
         * @param {{ x:number, y?:number, z:number } | null} [lookAt]
         */
        goToPosition: (position, lookAt = null) => {
          if (!position || typeof position.x !== 'number' || typeof position.z !== 'number') return
          set((state) => ({
            ui: {
              ...state.ui,
              cameraGoTo: {
                x: position.x,
                y: typeof position.y === 'number' ? position.y : 1.6,
                z: position.z,
                lookAt: lookAt
                  ? {
                      x: lookAt.x,
                      y: typeof lookAt.y === 'number' ? lookAt.y : 0.5,
                      z: lookAt.z
                    }
                  : null,
                tick: (state.ui.cameraGoTo?.tick || 0) + 1
              }
            }
          }))
        },

        /**
         * Vai até um token, jogador (player:id) ou objeto pelo id.
         */
        goToObject: (targetId) => {
          if (!targetId) return
          const state = get()
          let targetPos = null

          if (String(targetId).startsWith('player:')) {
            const playerId = String(targetId).slice('player:'.length)
            const player = state.players?.[playerId]
            targetPos = player?.position || null
          } else {
            const obj = (state.objects || []).find((o) => o.id === targetId)
            targetPos = obj?.position || null
          }

          if (!targetPos) return

          const standOff = 2.5
          get().goToPosition(
            {
              x: (targetPos.x || 0),
              y: 1.6,
              z: (targetPos.z || 0) + standOff
            },
            {
              x: targetPos.x || 0,
              y: (targetPos.y || 0) + 0.5,
              z: targetPos.z || 0
            }
          )
          get().selectToken(targetId)
        },

        /**
         * @returns {array}
         */
        getWaypoints: () => get().currentRoom?.map?.waypoints || [],

        /**
         * Salva um waypoint nomeado no mapa da sala.
         */
        addWaypoint: ({ name, position, lookAt } = {}) => {
          const room = get().currentRoom
          if (!room?.map) return null
          const pose = position || cameraPoseRef.current
          if (!pose || typeof pose.x !== 'number' || typeof pose.z !== 'number') return null

          const list = Array.isArray(room.map.waypoints) ? room.map.waypoints : []
          const waypoint = {
            id: crypto.randomUUID(),
            name: String(name || `Local ${list.length + 1}`).trim() || `Local ${list.length + 1}`,
            position: {
              x: pose.x,
              y: typeof pose.y === 'number' ? pose.y : 1.6,
              z: pose.z
            },
            lookAt: lookAt || pose.lookAt || null
          }

          const waypoints = [...list, waypoint]
          set((state) => ({
            currentRoom: {
              ...state.currentRoom,
              map: {
                ...state.currentRoom.map,
                waypoints
              }
            }
          }))
          const roomId = get().currentRoom?.id
          if (roomId) {
            roomService.updateRoom(roomId, { map: get().currentRoom.map })
          }
          return waypoint
        },

        /**
         * Cria waypoint a partir da câmera atual.
         */
        addWaypointFromCamera: (name) => get().addWaypoint({ name }),

        renameWaypoint: (waypointId, name) => {
          const nextName = String(name || '').trim()
          if (!waypointId || !nextName) return
          const room = get().currentRoom
          if (!room?.map) return
          const waypoints = (room.map.waypoints || []).map((wp) =>
            wp.id === waypointId ? { ...wp, name: nextName } : wp
          )
          set((state) => ({
            currentRoom: {
              ...state.currentRoom,
              map: { ...state.currentRoom.map, waypoints }
            }
          }))
          const roomId = get().currentRoom?.id
          if (roomId) roomService.updateRoom(roomId, { map: get().currentRoom.map })
        },

        removeWaypoint: (waypointId) => {
          if (!waypointId) return
          const room = get().currentRoom
          if (!room?.map) return
          const waypoints = (room.map.waypoints || []).filter((wp) => wp.id !== waypointId)
          set((state) => ({
            currentRoom: {
              ...state.currentRoom,
              map: { ...state.currentRoom.map, waypoints }
            }
          }))
          const roomId = get().currentRoom?.id
          if (roomId) roomService.updateRoom(roomId, { map: get().currentRoom.map })
        },

        goToWaypoint: (waypointId) => {
          const wp = (get().currentRoom?.map?.waypoints || []).find((w) => w.id === waypointId)
          if (!wp?.position) return
          get().goToPosition(wp.position, wp.lookAt || null)
        },

        /**
         * Abre overlay de interação (ex.: ficha no papel).
         * @param {string} objectId
         * @param {{ clientX?: number, clientY?: number }} [origin]
         */
        openInteraction: (objectId, origin = null) => {
          if (!objectId) return
          if (get().ui?.activeInteraction?.objectId === objectId) return
          const obj = (get().objects || []).find((o) => o.id === objectId)
          let interaction = obj?.properties?.interaction
          const name = obj?.properties?.name || ''
          const looksLikePaper = /paper[_\s-]?and[_\s-]?tablet/i.test(name)

          // Recupera props antigos do papel sem metadata de interação
          if ((!interaction || interaction.type !== 'document') && looksLikePaper) {
            interaction = {
              type: 'document',
              title: 'Ficha — Zuzu',
              pages: [
                '/interactions/zuzu/zuzu_ficha_p1.png',
                '/interactions/zuzu/zuzu_ficha_p2.png'
              ]
            }
            get().updateObject(objectId, {
              properties: {
                ...obj.properties,
                interactive: true,
                interaction
              }
            })
          }

          if (!interaction || interaction.type !== 'document') {
            if (!looksLikePaper && !obj?.properties?.interactive) return
            interaction = interaction?.type === 'document'
              ? interaction
              : {
                  type: 'document',
                  title: interaction?.title || obj.properties?.name || 'Documento',
                  pages: interaction?.pages || [
                    '/interactions/zuzu/zuzu_ficha_p1.png',
                    '/interactions/zuzu/zuzu_ficha_p2.png'
                  ]
                }
          }

          const ZUZU_PAGES = [
            '/interactions/zuzu/zuzu_ficha_p1.png',
            '/interactions/zuzu/zuzu_ficha_p2.png'
          ]
          let pages = Array.isArray(interaction.pages)
            ? interaction.pages.filter(Boolean)
            : interaction.imageUrl
              ? [interaction.imageUrl]
              : []
          // Garante a ficha Zuzu se páginas vierem vazias / inválidas
          if (pages.length === 0 || pages.every((p) => !String(p).includes('/interactions/'))) {
            pages = ZUZU_PAGES
          }
          if (pages.length === 0) return

          if (typeof document !== 'undefined' && document.pointerLockElement) {
            document.exitPointerLock?.()
          }

          set((state) => ({
            ui: {
              ...state.ui,
              focusedInteractId: null,
              activeInteraction: {
                objectId,
                type: 'document',
                title: interaction.title || obj.properties?.name || 'Documento',
                pages,
                pageIndex: 0,
                phase: 'rising',
                origin: {
                  x: typeof origin?.clientX === 'number' ? origin.clientX : window.innerWidth / 2,
                  y: typeof origin?.clientY === 'number' ? origin.clientY : window.innerHeight / 2
                }
              },
              suppressCameraLockUntil: performance.now() + 450,
              suppressInteractUntil: performance.now() + 200
            }
          }))
        },

        setInteractionPhase: (phase) => {
          set((state) => {
            if (!state.ui.activeInteraction) return state
            return {
              ui: {
                ...state.ui,
                activeInteraction: {
                  ...state.ui.activeInteraction,
                  phase
                }
              }
            }
          })
        },

        setInteractionPage: (pageIndex) => {
          set((state) => {
            const active = state.ui.activeInteraction
            if (!active?.pages?.length) return state
            const max = active.pages.length - 1
            const next = Math.max(0, Math.min(max, Number(pageIndex) || 0))
            return {
              ui: {
                ...state.ui,
                activeInteraction: { ...active, pageIndex: next }
              }
            }
          })
        },

        closeInteraction: () => {
          const active = get().ui.activeInteraction
          if (!active) return
          if (active.phase === 'closing') {
            get().clearInteraction()
            return
          }
          set((state) => ({
            ui: {
              ...state.ui,
              activeInteraction: state.ui.activeInteraction
                ? { ...state.ui.activeInteraction, phase: 'closing' }
                : null,
              focusedInteractId: null,
              suppressCameraLockUntil: 0,
              suppressInteractUntil: performance.now() + 700
            }
          }))
        },

        clearInteraction: () => {
          if (typeof document !== 'undefined' && document.pointerLockElement) {
            document.exitPointerLock?.()
          }
          set((state) => ({
            ui: {
              ...state.ui,
              activeInteraction: null,
              focusedInteractId: null,
              // Permite clicar na hora pra travar a câmera de novo
              suppressCameraLockUntil: 0,
              suppressInteractUntil: performance.now() + 700
            }
          }))
        },

        /**
         * Liga/desliga visibilidade de uma camada
         */
        setLayerVisible: (layerId, visible) => {
          if (!['environment', 'tokens', 'objects'].includes(layerId)) return
          set((state) => ({
            ui: {
              ...state.ui,
              layers: {
                ...state.ui.layers,
                [layerId]: Boolean(visible)
              }
            }
          }))
        },

        toggleLayer: (layerId) => {
          const current = get().ui?.layers?.[layerId]
          get().setLayerVisible(layerId, !current)
        },

        /**
         * Liga/desliga um NPC/objeto individual na cena
         */
        setObjectVisible: (objectId, visible) => {
          const obj = (get().objects || []).find((o) => o.id === objectId)
          if (!obj) return null
          return get().updateObject(objectId, { visible: Boolean(visible) })
        },

        toggleObjectVisible: (objectId) => {
          const obj = (get().objects || []).find((o) => o.id === objectId)
          if (!obj) return null
          const next = obj.visible === false ? true : false
          return get().setObjectVisible(objectId, next)
        },

        /**
         * Seleciona uma ferramenta
         */
        selectTool: (tool) => {
          set(state => ({
            ui: { ...state.ui, selectedTool: tool }
          }))
        },

        /**
         * Liga/desliga o modo editor de mapa (mestre).
         * Ao entrar, seleciona o FBX se existir; ao sair, limpa seleção de ambiente.
         */
        toggleEditor: () => {
          const next = !get().ui.showEditor
          get().setShowEditor(next)
        },

        setShowEditor: (enabled) => {
          const next = Boolean(enabled)
          set((state) => {
            if (state.ui.showEditor === next) return state
            const hasEnv = Boolean(state.currentRoom?.map?.environment?.objectUrl)
            let selectedTokenId = state.ui.selectedTokenId
            if (next && hasEnv && !selectedTokenId) {
              selectedTokenId = 'environment'
            }
            // Modo câmera: limpa seleção — não mexe/seleciona boneco no mapa
            if (!next) {
              selectedTokenId = null
            }
            return {
              ui: {
                ...state.ui,
                showEditor: next,
                transformMode: next ? state.ui.transformMode || 'translate' : 'translate',
                selectedTokenId,
                placeTokenMode: false,
                walkTokenMode: false,
                tokenWalk: null,
                tokenDragging: false
              }
            }
          })
        },

        /**
         * Atualiza o mapa
         */
        updateMap: (mapUpdates) => {
          set(state => ({
            mapData: state.mapData ? {
              ...state.mapData,
              ...mapUpdates
            } : mapUpdates,
            currentRoom: state.currentRoom ? {
              ...state.currentRoom,
              map: state.currentRoom.map ? {
                ...state.currentRoom.map,
                ...mapUpdates
              } : mapUpdates
            } : null
          }))
        },

        /**
         * Adiciona um objeto ao mapa
         */
        addObject: (object) => {
          const roomId = get().currentRoom?.id
          const created = roomService.addMapObject(roomId, object) || object
          set(state => {
            const entities = [
              ...(state.objects || []),
              created
            ]
            const room = state.currentRoom
            return {
              objects: entities,
              currentRoom: room
                ? {
                    ...room,
                    map: {
                      ...room.map,
                      entities: [...(room.map?.entities || []).filter((e) => e.id !== created.id), created]
                    }
                  }
                : room
            }
          })
          return created
        },

        /**
         * Remove um objeto do mapa
         */
        removeObject: (objectId) => {
          const existing = (get().objects || []).find((o) => o.id === objectId)
          for (const url of collectSpriteUrls(existing?.properties || {})) {
            revokeAssetUrl(url)
          }
          if (existing?.properties?.objectUrl) {
            revokeAssetUrl(existing.properties.objectUrl)
          }
          const roomId = get().currentRoom?.id
          roomService.removeMapObject(roomId, objectId)
          set(state => {
            const entities = state.objects.filter(obj => obj.id !== objectId)
            const room = state.currentRoom
            return {
              objects: entities,
              ui: {
                ...state.ui,
                selectedTokenId:
                  state.ui.selectedTokenId === objectId
                    ? null
                    : state.ui.selectedTokenId,
                placeTokenMode:
                  state.ui.selectedTokenId === objectId
                    ? false
                    : state.ui.placeTokenMode
              },
              currentRoom: room
                ? {
                    ...room,
                    map: {
                      ...room.map,
                      entities: (room.map?.entities || []).filter((e) => e.id !== objectId)
                    }
                  }
                : room
            }
          })
        },

        /**
         * Atualiza um objeto do mapa
         */
        updateObject: (objectId, updates) => {
          const roomId = get().currentRoom?.id
          roomService.updateMapObject(roomId, objectId, updates)
          set(state => {
            const entities = state.objects.map(obj =>
              obj.id === objectId ? { ...obj, ...updates } : obj
            )
            const room = state.currentRoom
            return {
              objects: entities,
              currentRoom: room
                ? {
                    ...room,
                    map: {
                      ...room.map,
                      entities: (room.map?.entities || []).map((e) =>
                        e.id === objectId ? { ...e, ...updates } : e
                      )
                    }
                  }
                : room
            }
          })
        },

        /**
         * Lista cenas salvas no navegador
         */
        listSavedScenes: () => sceneSaveService.listScenes(),

        /**
         * Salva a cena atual (mapa + tokens) com um nome
         */
        saveCurrentScene: (name, options = {}) => {
          const { currentRoom, objects } = get()
          if (!currentRoom?.map) {
            throw new Error('Nenhuma cena ativa para salvar.')
          }
          return sceneSaveService.saveScene(
            {
              name,
              map: currentRoom.map,
              objects: objects || currentRoom.map?.entities || []
            },
            options
          )
        },

        /**
         * Restaura ObjectURLs a partir dos assetIds persistidos (sala atual).
         */
        hydratePersistedAssets: async () => {
          const state = get()
          const env = await hydrateEnvironment(state.currentRoom?.map?.environment || null)
          const objects = await hydrateObjects(state.objects || [])

          set((prev) => {
            if (!prev.currentRoom) {
              return { objects }
            }
            const room = {
              ...prev.currentRoom,
              map: {
                ...prev.currentRoom.map,
                environment: env,
                entities: objects
              }
            }
            roomService.updateRoom(room.id, { map: room.map })
            return { currentRoom: room, objects }
          })
          return { environment: env, objects }
        },

        /**
         * Carrega uma cena salva na sala atual
         */
        loadSavedScene: async (sceneId) => {
          const snapshot = sceneSaveService.getScene(sceneId)
          if (!snapshot) {
            throw new Error('Cena não encontrada.')
          }

          const prevObjects = get().objects || []
          prevObjects.forEach((obj) => {
            for (const url of collectSpriteUrls(obj?.properties || {})) {
              revokeAssetUrl(url)
            }
            if (obj?.properties?.objectUrl) revokeAssetUrl(obj.properties.objectUrl)
          })

          const prevEnv = get().currentRoom?.map?.environment
          const nextEnvRaw = snapshot.map?.environment || null
          let nextEnv = nextEnvRaw
            ? {
                ...DEFAULT_ENVIRONMENT,
                ...nextEnvRaw,
                objectUrl: null
              }
            : null

          nextEnv = await hydrateEnvironment(nextEnv)

          // Fallback: mesmo asset/nome ainda em memória nesta sessão
          if (
            nextEnv &&
            !nextEnv.objectUrl &&
            prevEnv?.objectUrl &&
            ((nextEnv.assetId && nextEnv.assetId === prevEnv.assetId) ||
              (prevEnv.name && nextEnv.name && prevEnv.name === nextEnv.name))
          ) {
            nextEnv = { ...nextEnv, objectUrl: prevEnv.objectUrl }
          } else if (
            prevEnv?.objectUrl &&
            prevEnv.objectUrl !== nextEnv?.objectUrl
          ) {
            revokeAssetUrl(prevEnv.objectUrl)
          }

          const rawObjects = Array.isArray(snapshot.objects)
            ? snapshot.objects
            : Array.isArray(snapshot.map?.entities)
              ? snapshot.map.entities
              : []
          const objects = await hydrateObjects(rawObjects)

          const nextMap = {
            ...(get().currentRoom?.map || {}),
            ...snapshot.map,
            environment: nextEnv,
            atmosphere: {
              ...DEFAULT_ATMOSPHERE,
              ...(snapshot.map?.atmosphere || {})
            },
            entities: objects
          }

          set((state) => {
            if (!state.currentRoom) return state
            const room = {
              ...state.currentRoom,
              name: snapshot.name || state.currentRoom.name,
              map: nextMap
            }
            roomService.updateRoom(room.id, { name: room.name, map: room.map })
            return {
              currentRoom: room,
              objects,
              ui: {
                ...state.ui,
                selectedTokenId: null,
                placeTokenMode: false,
                walkTokenMode: false,
                tokenWalk: null,
                tokenDragging: false
              }
            }
          })

          return snapshot
        },

        /**
         * Remove uma cena salva
         */
        deleteSavedScene: (sceneId) => sceneSaveService.deleteScene(sceneId),

        /**
         * Limpa o estado
         */
        reset: () => {
          set({
            currentRoom: null,
            rooms: [],
            players: {},
            currentPlayer: null,
            connectedPlayers: [],
            mapData: null,
            objects: [],
            connection: {
              isConnected: false,
              isConnecting: false,
              error: null
            }
          })
        }
      }),
      {
        name: 'rpg-maestro-store',
        storage: createJSONStorage(resolveStorage),
        merge: (persisted, current) => {
          const saved = persisted && typeof persisted === 'object' ? persisted : {}
          return {
            ...current,
            ...saved,
            ui: {
              ...current.ui,
              ...(saved.ui || {}),
              placeTokenMode: false,
              selectedTokenId: null,
              tokenDragging: false,
              cameraGoTo: null,
              activeInteraction: null,
              focusedInteractId: null,
              suppressInteractUntil: 0,
              layers: {
                ...current.ui.layers,
                ...(saved.ui?.layers || {})
              },
              toolsPanelSize: {
                ...current.ui.toolsPanelSize,
                ...(saved.ui?.toolsPanelSize || {})
              }
            },
            objects: Array.isArray(saved.objects) ? saved.objects : current.objects,
            tokenFolders: Array.isArray(saved.tokenFolders) && saved.tokenFolders.length
              ? saved.tokenFolders
              : current.tokenFolders,
            connection: current.connection
          }
        },
        partialize: (state) => ({
          currentRoom: stripRoomTokenImages(state.currentRoom),
          rooms: Array.isArray(state.rooms)
            ? state.rooms.map(stripRoomTokenImages)
            : state.rooms,
          currentPlayer: state.currentPlayer,
          players: state.players,
          objects: stripTokenImageUrls(state.objects),
          tokenFolders: state.tokenFolders,
          ui: {
            ...state.ui,
            showEditor: false,
            placeTokenMode: false,
            walkTokenMode: false,
            tokenWalk: null,
            selectedTokenId: null,
            tokenDragging: false,
            transformMode: 'translate',
            cameraGoTo: null,
            activeInteraction: null,
            focusedInteractId: null,
            suppressInteractUntil: 0
          }
        })
      }
    )
  )
)