const STORAGE_KEY = 'rpg-maestro-scenes'

const generateId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeStorage(scenes) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(scenes))
}

function stripEnvironment(environment) {
  if (!environment) return null
  // Mantém assetId (IndexedDB); remove só a ObjectURL efêmera
  return {
    ...environment,
    objectUrl: null
  }
}

function stripObjects(objects) {
  if (!Array.isArray(objects)) return []
  return objects.map((obj) => {
    if (!obj?.properties) return obj
    const props = { ...obj.properties, imageUrl: null }
    if (Array.isArray(props.spriteVariants)) {
      props.spriteVariants = props.spriteVariants.map((variant) => ({
        ...variant,
        // Mantém imageAssetId; remove só a ObjectURL efêmera
        imageUrl: null
      }))
    }
    return {
      ...obj,
      properties: props
    }
  })
}

/**
 * Snapshots nomeados de cena (mapa + tokens).
 * Blobs ficam no IndexedDB referenciados por assetId / imageAssetId.
 */
class SceneSaveService {
  listScenes() {
    return readStorage()
      .slice()
      .sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)))
  }

  getScene(id) {
    return readStorage().find((scene) => scene.id === id) || null
  }

  /**
   * @param {{ name: string, map: object, objects?: array, tokenFolders?: array }} payload
   * @param {{ id?: string }} [options] — passa id para sobrescrever
   */
  saveScene(payload, options = {}) {
    const name = String(payload?.name || '').trim()
    if (!name) {
      throw new Error('Informe um nome para a cena.')
    }

    const scenes = readStorage()
    const now = new Date().toISOString()
    const existingId = options.id || scenes.find((s) => s.name.toLowerCase() === name.toLowerCase())?.id
    const map = payload.map ? { ...payload.map } : {}
    if (map.environment) {
      map.environment = stripEnvironment(map.environment)
    }
    map.entities = stripObjects(payload.objects || map.entities || [])

    const tokenFolders = Array.isArray(payload.tokenFolders)
      ? payload.tokenFolders.map((folder) => ({
          id: folder.id,
          name: folder.name,
          parentId: folder.parentId ?? null
        }))
      : []

    const snapshot = {
      id: existingId || generateId(),
      name,
      createdAt: existingId
        ? scenes.find((s) => s.id === existingId)?.createdAt || now
        : now,
      updatedAt: now,
      map,
      objects: stripObjects(payload.objects || []),
      tokenFolders
    }

    const next = existingId
      ? scenes.map((scene) => (scene.id === existingId ? snapshot : scene))
      : [snapshot, ...scenes]

    writeStorage(next)
    return snapshot
  }

  /** True se já existe cena com este nome (case-insensitive). */
  hasSceneName(name, { excludeId = null } = {}) {
    const needle = String(name || '').trim().toLowerCase()
    if (!needle) return false
    return readStorage().some(
      (scene) =>
        scene.name?.toLowerCase() === needle &&
        (!excludeId || scene.id !== excludeId)
    )
  }

  deleteScene(id) {
    const scenes = readStorage()
    const next = scenes.filter((scene) => scene.id !== id)
    writeStorage(next)
    return next.length !== scenes.length
  }

  /** Exporta uma cena (JSON sem blobs — só assetIds). */
  exportSceneJson(id) {
    const scene = this.getScene(id)
    if (!scene) throw new Error('Cena não encontrada.')
    return JSON.stringify(
      {
        version: 1,
        type: 'rpg-maestro-scene',
        exportedAt: new Date().toISOString(),
        scene
      },
      null,
      2
    )
  }

  downloadScene(id) {
    const json = this.exportSceneJson(id)
    const scene = this.getScene(id)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cena-${(scene?.name || id).replace(/\s+/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  /** Importa JSON de cena para a biblioteca local. */
  importSceneJson(raw) {
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw
    const scene = data?.scene || data
    if (!scene?.map && !scene?.objects) {
      throw new Error('JSON de cena inválido')
    }
    return this.saveScene(
      {
        name: scene.name || `Importada ${new Date().toLocaleString('pt-BR')}`,
        map: scene.map || {},
        objects: scene.objects || scene.map?.entities || [],
        tokenFolders: scene.tokenFolders || []
      },
      {}
    )
  }
}

export const sceneSaveService = new SceneSaveService()
export default sceneSaveService
