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
   * @param {{ name: string, map: object, objects?: array }} payload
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

    const snapshot = {
      id: existingId || generateId(),
      name,
      createdAt: existingId
        ? scenes.find((s) => s.id === existingId)?.createdAt || now
        : now,
      updatedAt: now,
      map,
      objects: stripObjects(payload.objects || [])
    }

    const next = existingId
      ? scenes.map((scene) => (scene.id === existingId ? snapshot : scene))
      : [snapshot, ...scenes]

    writeStorage(next)
    return snapshot
  }

  deleteScene(id) {
    const scenes = readStorage()
    const next = scenes.filter((scene) => scene.id !== id)
    writeStorage(next)
    return next.length !== scenes.length
  }
}

export const sceneSaveService = new SceneSaveService()
export default sceneSaveService
