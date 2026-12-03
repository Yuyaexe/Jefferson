import { describe, it, expect, vi, beforeEach } from 'vitest'
import { parseGIF, decompressFrames } from 'gifuct-js'

/**
 * GIF 1x1 de 2 frames (GIF89a) mínimo, gerado offline.
 * Header + logical screen + 2 image blocks simplificados via gifuct roundtrip check.
 */
function buildTinyGif() {
  // GIF89a, 1x1, GCT 2 cores, 2 frames com delay
  return Uint8Array.from([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, // GIF89a
    0x01, 0x00, 0x01, 0x00, // 1x1
    0x80, 0x00, 0x00, // GCT flag, bg, aspect
    0x00, 0x00, 0x00, 0xff, 0xff, 0xff, // 2 colors
    // Graphic Control Extension frame 1
    0x21, 0xf9, 0x04, 0x00, 0x0a, 0x00, 0x00, 0x00,
    // Image Descriptor
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    // LZW min code size + block
    0x02, 0x02, 0x4c, 0x01, 0x00,
    // Graphic Control Extension frame 2
    0x21, 0xf9, 0x04, 0x00, 0x0a, 0x00, 0x00, 0x00,
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0x02, 0x02, 0x4c, 0x01, 0x00,
    0x3b // trailer
  ]).buffer
}

describe('gifuct-js decode', () => {
  it('parseia GIF e devolve frames com patch', () => {
    const gif = parseGIF(buildTinyGif())
    const frames = decompressFrames(gif, true)
    expect(frames.length).toBeGreaterThanOrEqual(1)
    expect(frames[0].patch).toBeTruthy()
    expect(frames[0].dims.width).toBe(1)
    expect(frames[0].dims.height).toBe(1)
  })
})

describe('gifTexture loader', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('marca buffer não-GIF como not-gif', async () => {
    const pngHeader = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).buffer
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => pngHeader
    })

    const { loadGifTextureEntry } = await import('../services/gifTexture.js')
    const entry = loadGifTextureEntry('blob:fake-png')
    await entry.promise
    expect(entry.status).toBe('not-gif')
  })

  it('reconhece magic bytes de GIF no fetch', async () => {
    const mockCtx = {
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
      putImageData: vi.fn(),
      drawImage: vi.fn(),
      clearRect: vi.fn()
    }
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = vi.fn(() => mockCtx)

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => buildTinyGif()
    })

    try {
      const { loadGifTextureEntry, updateGifTexture } = await import('../services/gifTexture.js')
      const entry = loadGifTextureEntry('blob:fake-gif')
      await entry.promise

      expect(entry.status).toBe('success')
      expect(entry.frames.length).toBeGreaterThanOrEqual(1)
      expect(entry.texture).toBeTruthy()

      expect(entry.frameIndex).toBe(0)
      const delaySec = Math.max((entry.frames[0].delay || 20) / 1000, 0.02) + 0.01
      updateGifTexture(entry, delaySec)
      if (entry.frames.length > 1) {
        expect(entry.frameIndex).toBe(1)
      }
    } finally {
      HTMLCanvasElement.prototype.getContext = original
    }
  })
})
