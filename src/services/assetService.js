/**
 * Serviço de assets (FBX / imagens de token).
 * ObjectURLs são efêmeros; blobs ficam no IndexedDB para sobreviver a
 * salvar/carregar cena e ao reload da página.
 */

import { GAME_CONFIG } from '../config/game'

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
  if (!file) return false
  const name = String(file.name || '').toLowerCase()
  if (name.endsWith('.fbx')) return true
  // Alguns exploradores mandam MIME genérico sem extensão no name
  const mime = String(file.type || '').toLowerCase()
  return mime.includes('fbx') || mime === 'application/octet-stream' && name.includes('fbx')
}


export function isGltfFile(file) {
  if (!file?.name) return false
  const name = file.name.toLowerCase()
  return name.endsWith('.glb') || name.endsWith('.gltf')
}

/** FBX ou glTF/GLB. */
export function isModelFile(file) {
  return isFbxFile(file) || isGltfFile(file)
}

/**
 * Detecta formato do modelo por nome/extensão/meta.
 * @param {string|{ name?: string, format?: string, objectUrl?: string }|File|null} input
 * @returns {'fbx'|'glb'|'gltf'}
 */
export function detectModelFormat(input) {
  if (!input) return 'fbx'
  if (typeof input === 'string') {
    const n = input.toLowerCase()
    if (n.includes('.glb') || n === 'glb') return 'glb'
    if (n.includes('.gltf') || n === 'gltf') return 'gltf'
    return 'fbx'
  }
  const format = String(input.format || '').toLowerCase()
  if (format === 'glb' || format === 'gltf' || format === 'fbx') return format
  const name = String(input.name || input.objectUrl || input.remoteUrl || '').toLowerCase()
  if (name.endsWith('.glb') || name.includes('.glb')) return 'glb'
  if (name.endsWith('.gltf') || name.includes('.gltf')) return 'gltf'
  if (typeof File !== 'undefined' && input instanceof File) {
    if (isGltfFile(input)) {
      return input.name.toLowerCase().endsWith('.gltf') ? 'gltf' : 'glb'
    }
  }
  return 'fbx'
}

export function defaultScaleForFormat(format) {
  return format === 'fbx' ? 0.01 : 1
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
  const id = meta.assetId || generateId()
  const name = meta.name || file.name || `asset-${id}`
  const mimeType = meta.mimeType || file.type || 'application/octet-stream'
  const blob = file instanceof Blob ? file : new Blob([file], { type: mimeType })
  await putAssetRecord({ id, name, mimeType, blob })
  const objectUrl = trackObjectUrl(URL.createObjectURL(blob))
  resolvedUrlByAssetId.set(id, objectUrl)
  return {
    assetId: id,
    name,
    mimeType,
    objectUrl,
    remoteUrl: `/assets/${id}`
  }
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

/** Extrai id de /assets/<id> (absoluto ou relativo). */
export function extractAssetIdFromUrl(url) {
  if (!url || typeof url !== 'string') return null
  const match = url.match(/\/assets\/([^/?#]+)/i)
  return match?.[1] || null
}

/**
 * Resolve URL absoluta do asset no servidor (ou blob: local).
 * @param {string|null|undefined} remoteUrl
 * @param {string|null|undefined} assetId
 */
export function absoluteAssetUrl(remoteUrl = null, assetId = null) {
  if (remoteUrl && typeof remoteUrl === 'string') {
    if (
      remoteUrl.startsWith('blob:') ||
      remoteUrl.startsWith('data:') ||
      /^https?:\/\//i.test(remoteUrl)
    ) {
      return remoteUrl
    }
  }
  const id = assetId || extractAssetIdFromUrl(remoteUrl)
  if (!id) return remoteUrl || null
  const base = String(GAME_CONFIG.SERVER_URL || 'http://localhost:4000').replace(/\/$/, '')
  return `${base}/assets/${id}`
}

/**
 * Envia blob para o servidor (POST multipart).
 * @param {string} assetId
 * @param {Blob} blob
 * @param {string} [fileName]
 */
export async function uploadAssetToServer(assetId, blob, fileName = 'asset.bin') {
  if (!assetId || !blob) return null
  const base = String(GAME_CONFIG.SERVER_URL || '').replace(/\/$/, '')
  const form = new FormData()
  form.append('file', blob, fileName)
  const res = await fetch(`${base}/assets/${assetId}`, { method: 'POST', body: form })
  if (!res.ok) throw new Error(`Upload falhou (${res.status})`)
  return res.json()
}

/**
 * Grava blob no IndexedDB e devolve ObjectURL estável nesta sessão.
 * @param {string} assetId
 * @param {Blob} blob
 * @param {{ name?: string, mimeType?: string, remoteUrl?: string }} [meta]
 */
export async function cacheAssetBlob(assetId, blob, meta = {}) {
  if (!assetId || !blob) return null

  await putAssetRecord({
    id: assetId,
    name: meta.name || `asset-${assetId}`,
    mimeType:
      meta.mimeType || blob.type || 'application/octet-stream',
    blob,
    remoteUrl: meta.remoteUrl || `/assets/${assetId}`
  })

  const existing = resolvedUrlByAssetId.get(assetId)
  if (existing) {
    try {
      URL.revokeObjectURL(existing)
    } catch {
      /* ignore */
    }
    activeUrls.delete(existing)
    resolvedUrlByAssetId.delete(assetId)
  }

  return resolveAssetUrl(assetId)
}

/** Downloads em andamento (evita 2 fetches do mesmo asset). */
const inflightAssetLoads = new Map()

/**
 * Cache IndexedDB primeiro; se faltar, baixa e grava.
 * @param {{ assetId?: string|null, remoteUrl?: string|null, onProgress?: (p: { received: number, total: number }) => void }} opts
 * @returns {Promise<{ objectUrl: string, fromCache: boolean, bytes: { received: number, total: number } }>}
 */
export async function loadCachedOrRemoteAsset({
  assetId = null,
  remoteUrl = null,
  onProgress = null
} = {}) {
  const id = assetId || extractAssetIdFromUrl(remoteUrl)
  const url = absoluteAssetUrl(remoteUrl, id)
  if (!url && !id) {
    throw new Error('URL de asset inválida')
  }

  if (id) {
    const cachedUrl = await resolveAssetUrl(id)
    if (cachedUrl) {
      const record = await getAssetRecord(id)
      const size = record?.blob?.size || 0
      return {
        objectUrl: cachedUrl,
        fromCache: true,
        bytes: { received: size, total: size }
      }
    }
  }

  const inflightKey = id || url
  if (inflightAssetLoads.has(inflightKey)) {
    return inflightAssetLoads.get(inflightKey)
  }

  const promise = (async () => {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(
        `Não achou o arquivo no servidor (${response.status}). Confirme npm run server.`
      )
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase()
    if (contentType.includes('text/html')) {
      throw new Error(
        'O FBX veio do Vite (HTML), não do servidor. Confira VITE_SERVER_URL no .env (porta 4000).'
      )
    }

    const total = Number(response.headers.get('content-length')) || 0
    let blob

    if (!response.body?.getReader) {
      blob = await response.blob()
      onProgress?.({ received: blob.size, total: blob.size })
    } else {
      const reader = response.body.getReader()
      const chunks = []
      let received = 0
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        received += value.byteLength
        onProgress?.({ received, total })
      }
      blob = new Blob(chunks, {
        type: response.headers.get('content-type') || 'application/octet-stream'
      })
    }

    const size = blob.size
    let objectUrl = null

    if (id) {
      const fileName = decodeURIComponent(
        response.headers
          .get('content-disposition')
          ?.match(/filename\*?=(?:UTF-8''|")?([^";]+)"?/i)?.[1] || `asset-${id}`
      )
      objectUrl = await cacheAssetBlob(id, blob, {
        name: fileName,
        mimeType: blob.type || contentType || 'application/octet-stream',
        remoteUrl: url
      })
    }

    if (!objectUrl) {
      objectUrl = trackObjectUrl(URL.createObjectURL(blob))
    }

    return {
      objectUrl,
      fromCache: false,
      bytes: { received: size, total: total || size }
    }
  })()

  inflightAssetLoads.set(inflightKey, promise)
  try {
    return await promise
  } finally {
    inflightAssetLoads.delete(inflightKey)
  }
}

/**
 * Importa FBX / GLB / GLTF e devolve metadados + ObjectURL.
 * @param {File} file
 * @param {{ roomId?: string, assetId?: string }} [options]
 */
export async function importModelFile(file, options = {}) {
  if (!file) throw new Error('Nenhum arquivo selecionado.')
  if (!isModelFile(file)) {
    throw new Error('Formato inválido. Use .fbx, .glb ou .gltf.')
  }

  const format = detectModelFormat(file)
  const mimeFallback =
    format === 'glb'
      ? 'model/gltf-binary'
      : format === 'gltf'
        ? 'model/gltf+json'
        : 'application/octet-stream'

  const persisted = await persistAssetFile(file, {
    name: file.name,
    mimeType: file.type || mimeFallback,
    assetId: options.assetId || undefined
  })

  return {
    format,
    name: persisted.name,
    assetId: persisted.assetId,
    remoteUrl: persisted.remoteUrl || (persisted.assetId ? `/assets/${persisted.assetId}` : null),
    objectUrl: persisted.objectUrl,
    scale: defaultScaleForFormat(format),
    position: { x: 0, y: 0, z: 0 },
    rotationY: 0,
    textureMap: null
  }
}

function isZipFile(file) {
  if (!file) return false
  const name = String(file.name || '').toLowerCase()
  return (
    name.endsWith('.zip') ||
    file.type === 'application/zip' ||
    file.type === 'application/x-zip-compressed'
  )
}

/**
 * Importa modelo com texturas companheiras (multi-file ou zip).
 * @param {FileList|File[]} files
 * @param {{ roomId?: string, assetId?: string }} [options]
 */
export async function importModelBundle(files, options = {}) {
  const list = Array.from(files || []).filter(Boolean)
  if (!list.length) throw new Error('Nenhum arquivo selecionado.')

  /** @type {File[]} */
  let working = list
  if (list.length === 1 && isZipFile(list[0])) {
    const JSZip = (await import('jszip')).default
    const zip = await JSZip.loadAsync(list[0])
    working = []
    for (const entry of Object.values(zip.files)) {
      if (entry.dir) continue
      const name = entry.name.split('/').pop()
      if (!name || name.startsWith('.')) continue
      const lower = name.toLowerCase()
      const blob = await entry.async('blob')
      let mime = 'application/octet-stream'
      if (/\.png$/i.test(lower)) mime = 'image/png'
      else if (/\.jpe?g$/i.test(lower)) mime = 'image/jpeg'
      else if (/\.webp$/i.test(lower)) mime = 'image/webp'
      else if (/\.glb$/i.test(lower)) mime = 'model/gltf-binary'
      else if (/\.gltf$/i.test(lower)) mime = 'model/gltf+json'
      working.push(new File([blob], name, { type: mime }))
    }
  }

  const modelFile =
    working.find((f) => isModelFile(f) && detectModelFormat(f) !== 'fbx') ||
    working.find((f) => isModelFile(f))
  if (!modelFile) {
    throw new Error(
      'Selecione um .glb (preferido), .gltf, .fbx — ou um .zip com o modelo.'
    )
  }

  const textures = working.filter((f) => f !== modelFile && isImageFile(f))
  const meta = await importModelFile(modelFile, options)

  /** @type {Record<string, string>} */
  const textureMap = {}
  for (const tex of textures) {
    const persisted = await persistAssetFile(tex, {
      name: tex.name,
      mimeType: tex.type || 'application/octet-stream'
    })
    const base = String(tex.name || '').split(/[/\\]/).pop()
    if (base && persisted.objectUrl) {
      textureMap[base] = persisted.objectUrl
      textureMap[base.toLowerCase()] = persisted.objectUrl
    }
  }

  return {
    ...meta,
    textureMap: Object.keys(textureMap).length ? textureMap : null,
    textureCount: textures.length
  }
}

/**
 * @deprecated Prefira importModelFile — mantido para testes/compat.
 * @param {File} file
 * @param {{ roomId?: string, assetId?: string }} [options]
 */
export async function importFbxFile(file, options = {}) {
  if (!file) throw new Error('Nenhum arquivo selecionado.')
  if (!isFbxFile(file)) {
    throw new Error('Formato inválido. Selecione um arquivo .fbx.')
  }
  return importModelFile(file, options)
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
  importModelFile,
  importModelBundle,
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
