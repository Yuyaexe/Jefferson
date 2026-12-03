/**
 * Carrega GIFs animados como CanvasTexture do Three.js.
 * Browsers congelam o 1º frame ao usar TextureLoader / drawImage de <img>;
 * aqui decodificamos os frames com gifuct-js e compomos no canvas.
 */

import { parseGIF, decompressFrames } from 'gifuct-js'
import * as THREE from 'three'

/** @type {Map<string, object>} */
const cache = new Map()

function isGifBuffer(buffer) {
  if (!buffer || buffer.byteLength < 6) return false
  const b = new Uint8Array(buffer)
  // GIF87a / GIF89a
  return (
    b[0] === 0x47 &&
    b[1] === 0x49 &&
    b[2] === 0x46 &&
    b[3] === 0x38 &&
    (b[4] === 0x37 || b[4] === 0x39) &&
    b[5] === 0x61
  )
}

function createTextureFromCanvas(canvas) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.premultiplyAlpha = false
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

function drawPatch(entry, frame) {
  const { tempCanvas, tempCtx, gifCtx } = entry
  const dims = frame.dims

  if (
    !entry.frameImageData ||
    entry.frameImageData.width !== dims.width ||
    entry.frameImageData.height !== dims.height
  ) {
    tempCanvas.width = dims.width
    tempCanvas.height = dims.height
    entry.frameImageData = tempCtx.createImageData(dims.width, dims.height)
  }

  entry.frameImageData.data.set(frame.patch)
  tempCtx.putImageData(entry.frameImageData, 0, 0)
  gifCtx.drawImage(tempCanvas, dims.left, dims.top)
}

function paintFrame(entry, frameIndex) {
  const frame = entry.frames[frameIndex]
  if (!frame) return

  // Ao reiniciar o loop, limpa o buffer composto
  if (frameIndex === 0) {
    entry.gifCtx.clearRect(0, 0, entry.width, entry.height)
    entry.needsDisposal = false
  } else if (entry.needsDisposal) {
    entry.gifCtx.clearRect(0, 0, entry.width, entry.height)
    entry.needsDisposal = false
  }

  drawPatch(entry, frame)
  entry.outputCtx.clearRect(0, 0, entry.width, entry.height)
  entry.outputCtx.drawImage(entry.gifCanvas, 0, 0)
  entry.texture.needsUpdate = true

  if (frame.disposalType === 2) {
    entry.needsDisposal = true
  }
}

/**
 * @param {string} url
 * @returns {Promise<object|null>} entry animada ou null se não for GIF
 */
async function decodeGifUrl(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Falha ao baixar imagem.')
  const buffer = await response.arrayBuffer()
  if (!isGifBuffer(buffer)) return null

  const gif = parseGIF(buffer)
  const frames = decompressFrames(gif, true)
  if (!frames?.length) throw new Error('GIF sem frames.')

  const width = gif.lsd?.width || frames[0].dims.width
  const height = gif.lsd?.height || frames[0].dims.height

  const outputCanvas = document.createElement('canvas')
  outputCanvas.width = width
  outputCanvas.height = height
  const outputCtx = outputCanvas.getContext('2d', { willReadFrequently: true, alpha: true })

  const gifCanvas = document.createElement('canvas')
  gifCanvas.width = width
  gifCanvas.height = height
  const gifCtx = gifCanvas.getContext('2d', { willReadFrequently: true, alpha: true })

  const tempCanvas = document.createElement('canvas')
  const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true, alpha: true })

  if (!outputCtx || !gifCtx || !tempCtx) {
    throw new Error('Canvas 2D indisponível para GIF.')
  }

  const texture = createTextureFromCanvas(outputCanvas)

  const entry = {
    kind: 'gif',
    url,
    frames,
    width,
    height,
    outputCanvas,
    outputCtx,
    gifCanvas,
    gifCtx,
    tempCanvas,
    tempCtx,
    frameImageData: null,
    texture,
    frameIndex: 0,
    elapsed: 0,
    needsDisposal: false,
    status: 'success',
    error: null
  }

  paintFrame(entry, 0)
  return entry
}

/**
 * Carrega (com cache) uma textura GIF animada. Retorna null se a URL não for GIF.
 * Uso com Suspense: throw da promise enquanto pending.
 */
export function loadGifTextureEntry(url) {
  if (!url) return null

  let entry = cache.get(url)
  if (entry) return entry

  entry = {
    kind: 'gif',
    status: 'pending',
    promise: null,
    texture: null,
    frames: null,
    error: null
  }

  entry.promise = decodeGifUrl(url)
    .then((decoded) => {
      if (!decoded) {
        // Não é GIF — marca para o caller cair no loader estático
        entry.status = 'not-gif'
        entry.texture = null
        return entry
      }
      Object.assign(entry, decoded)
      entry.status = 'success'
      return entry
    })
    .catch((err) => {
      entry.status = 'error'
      entry.error = err instanceof Error ? err : new Error(String(err))
      throw entry.error
    })

  cache.set(url, entry)
  return entry
}

/**
 * Avança a animação com base no delta (segundos).
 * @param {object} entry
 * @param {number} deltaSec
 */
export function updateGifTexture(entry, deltaSec) {
  if (!entry || entry.status !== 'success' || entry.kind !== 'gif') return
  if (!entry.frames?.length) return

  entry.elapsed += Math.max(0, deltaSec) * 1000

  let guard = 0
  while (guard < 8) {
    const frame = entry.frames[entry.frameIndex]
    // delay do gifuct vem em ms; alguns GIFs reportam 0 → mínimo 20ms
    const delayMs = Math.max(frame?.delay || 0, 20)
    if (entry.elapsed < delayMs) break
    entry.elapsed -= delayMs
    entry.frameIndex = (entry.frameIndex + 1) % entry.frames.length
    paintFrame(entry, entry.frameIndex)
    guard += 1
  }
}

export function isGifFileName(name) {
  return Boolean(name && /\.gif$/i.test(name))
}

export function isGifMime(mime) {
  return Boolean(mime && /image\/gif/i.test(mime))
}

export default {
  loadGifTextureEntry,
  updateGifTexture,
  isGifFileName,
  isGifMime
}
