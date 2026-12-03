/**
 * Serviço de assets (FBX / imagens de token).
 * ObjectURLs são efêmeros; blobs ficam no IndexedDB para sobreviver a
 * salvar/carregar cena e ao reload da página.
 */

const DB_NAME = 'rpg-maestro-assets'
const DB_VERSION = 1
const STORE_NAME = 'blobs'

const activeUrls = new Set()
/** @type {Map<string, { id: string, name: string, mimeType: string, blob: Blob }>} */
const memoryAssets = new Map()
/** Cache assetId → objectUrl já criado nesta sessão */
const resolvedUrlByAssetId = new Map()

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|svg)$/i
const IMAGE_MIME = /^image\//i

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Falha ao abrir IndexedDB'))
  })
}

function idbRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function putAssetRecord(record) {
  memoryAssets.set(record.id, record)
  try {
    const db = await openDb()
    const tx = db.transaction(STORE_NAME, 'readwrite')
    await idbRequest(tx.objectStore(STORE_NAME).put(record))
    db.close()
  } catch {
    // Memória basta em testes / ambientes sem IDB
  }
  return record
}

async function getAssetRecord(assetId) {
  if (!assetId) return null
  if (memoryAssets.has(assetId)) return memoryAssets.get(assetId)
  try {
    const db = await openDb()
    const tx = db.transaction(STORE_NAME, 'readonly')
    const record = await idbRequest(tx.objectStore(STORE_NAME).get(assetId))
    db.close()
    if (record) memoryAssets.set(assetId, record)
    return record || null
  } catch {
    return null
  }
}

function trackObjectUrl(objectUrl) {
  if (objectUrl) activeUrls.add(objectUrl)
  return objectUrl
}

export function isFbxFile(file) {
  if (!file?.name) return false
  return file.name.toLowerCase().endsWith('.fbx')
}

export function isImageFile(file) {
  if (!file) return false
  if (file.type && IMAGE_MIME.test(file.type)) return true
  return IMAGE_EXT.test(file.name || '')
}

/**
 * Persiste um File/Blob e devolve metadados + ObjectURL.
 * @param {File|Blob} file
 * @param {{ name?: string, mimeType?: string }} [meta]
 */
export async function persistAssetFile(file, meta = {}) {
  if (!file) throw new Error('Nenhum arquivo selecionado.')
  const id = generateId()
  const name = meta.name || file.name || `asset-${id}`
  const mimeType = meta.mimeType || file.type || 'application/octet-stream'
  const blob = file instanceof Blob ? file : new Blob([file], { type: mimeType })
  await putAssetRecord({ id, name, mimeType, blob })
  const objectUrl = trackObjectUrl(URL.createObjectURL(blob))
  resolvedUrlByAssetId.set(id, objectUrl)
  return { assetId: id, name, mimeType, objectUrl }
}

/**
 * Recria um ObjectURL a partir do asset persistido.
 * @param {string} assetId
 * @returns {Promise<string|null>}
 */
export async function resolveAssetUrl(assetId) {
  if (!assetId) return null
  const cached = resolvedUrlByAssetId.get(assetId)
  if (cached) return cached
  const record = await getAssetRecord(assetId)
  if (!record?.blob) return null
  const objectUrl = trackObjectUrl(URL.createObjectURL(record.blob))
  resolvedUrlByAssetId.set(assetId, objectUrl)
  return objectUrl
}

/**
 * Importa um arquivo FBX e devolve metadados + ObjectURL.
 * @param {File} file
 */
export async function importFbxFile(file) {
  if (!file) throw new Error('Nenhum arquivo selecionado.')
  if (!isFbxFile(file)) {
    throw new Error('Formato inválido. Selecione um arquivo .fbx.')
  }

  const persisted = await persistAssetFile(file)
  return {
    format: 'fbx',
    name: persisted.name,
    assetId: persisted.assetId,
    objectUrl: persisted.objectUrl,
    scale: 0.01,
    position: { x: 0, y: 0, z: 0 },
    rotationY: 0
  }
}

/**
 * Importa imagem para usar como token/NPC.
 * @param {File} file
 */
export async function importImageFile(file) {
  if (!file) throw new Error('Nenhuma imagem selecionada.')
  if (!isImageFile(file)) {
    throw new Error('Formato inválido. Use PNG, JPG, WEBP ou GIF.')
  }

  const persisted = await persistAssetFile(file)
  return {
    format: 'image',
    name: persisted.name,
    mimeType: persisted.mimeType,
    assetId: persisted.assetId,
    objectUrl: persisted.objectUrl
  }
}

/**
 * Restaura objectUrl do ambiente a partir do assetId.
 * @param {object|null|undefined} environment
 */
export async function hydrateEnvironment(environment) {
  if (!environment) return null
  const assetId = environment.assetId || null
  let objectUrl = environment.objectUrl || null
  if (assetId) {
    objectUrl = (await resolveAssetUrl(assetId)) || objectUrl
  }
  return {
    ...environment,
    assetId,
    objectUrl: objectUrl || null
  }
}

/**
 * Restaura URLs efêmeras de tokens (image) e props (FBX) a partir dos assetIds.
 * @param {array} objects
 */
export async function hydrateObjects(objects) {
  if (!Array.isArray(objects)) return []
  return Promise.all(
    objects.map(async (obj) => {
      const props = { ...(obj?.properties || {}) }
      const modelAssetId = props.assetId || null

      if (Array.isArray(props.spriteVariants) && props.spriteVariants.length > 0) {
        props.spriteVariants = await Promise.all(
          props.spriteVariants.map(async (variant) => {
            const assetId = variant?.imageAssetId || null
            if (!assetId) {
              return {
                ...variant,
                imageAssetId: null,
                imageUrl: variant?.imageUrl || null
              }
            }
            return {
              ...variant,
              imageAssetId: assetId,
              imageUrl: (await resolveAssetUrl(assetId)) || variant?.imageUrl || null
            }
          })
        )
        const active =
          props.spriteVariants.find((v) => v.id === props.activeSpriteId) ||
          props.spriteVariants[0]
        props.activeSpriteId = active?.id || null
        props.imageUrl = active?.imageUrl || null
        props.imageName = active?.imageName || props.imageName || null
        props.imageMime = active?.imageMime || props.imageMime || null
        props.imageAssetId = active?.imageAssetId || null
        props.activeEnables = active?.enables || null
      } else {
        const imageAssetId = props.imageAssetId || null
        if (imageAssetId) {
          props.imageAssetId = imageAssetId
          props.imageUrl = (await resolveAssetUrl(imageAssetId)) || props.imageUrl || null
        } else {
          props.imageAssetId = null
          props.imageUrl = props.imageUrl || null
        }
      }

      if (modelAssetId) {
        props.assetId = modelAssetId
        props.objectUrl = (await resolveAssetUrl(modelAssetId)) || props.objectUrl || null
      } else {
        props.objectUrl = props.objectUrl || null
      }

      return { ...obj, properties: props }
    })
  )
}

/**
 * Revoga um ObjectURL específico.
 * @param {string|null|undefined} objectUrl
 */
export function revokeAssetUrl(objectUrl) {
  if (!objectUrl || !objectUrl.startsWith('blob:')) return
  for (const [assetId, url] of resolvedUrlByAssetId.entries()) {
    if (url === objectUrl) resolvedUrlByAssetId.delete(assetId)
  }
  if (activeUrls.has(objectUrl)) {
    URL.revokeObjectURL(objectUrl)
    activeUrls.delete(objectUrl)
  } else {
    try {
      URL.revokeObjectURL(objectUrl)
    } catch {
      // ignore
    }
  }
}

/**
 * Revoga todos os ObjectURLs rastreados (não apaga blobs do IndexedDB).
 */
export function revokeAllAssetUrls() {
  for (const url of activeUrls) {
    URL.revokeObjectURL(url)
  }
  activeUrls.clear()
  resolvedUrlByAssetId.clear()
}

/** Limpa cache em memória (testes). */
export function clearMemoryAssetStore() {
  memoryAssets.clear()
  revokeAllAssetUrls()
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    revokeAllAssetUrls()
  })
}

export const assetService = {
  importFbxFile,
  importImageFile,
  persistAssetFile,
  resolveAssetUrl,
  hydrateEnvironment,
  hydrateObjects,
  revokeAssetUrl,
  revokeAllAssetUrls,
  clearMemoryAssetStore,
  isFbxFile,
  isImageFile
}

export default assetService
