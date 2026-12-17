import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  importFbxFile,
  importModelFile,
  importImageFile,
  revokeAssetUrl,
  revokeAllAssetUrls,
  clearMemoryAssetStore,
  resolveAssetUrl,
  hydrateEnvironment,
  hydrateObjects,
  isFbxFile,
  isGltfFile,
  isModelFile,
  detectModelFormat,
  isImageFile
} from '../services/assetService'

describe('assetService', () => {
  beforeEach(() => {
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn()
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = vi.fn()
    }
    clearMemoryAssetStore()
  })

  afterEach(() => {
    clearMemoryAssetStore()
    vi.restoreAllMocks()
  })

  it('valida extensão .fbx / .glb', () => {
    expect(isFbxFile({ name: 'mapa.fbx' })).toBe(true)
    expect(isFbxFile({ name: 'mapa.FBX' })).toBe(true)
    expect(isFbxFile({ name: 'mapa.glb' })).toBe(false)
    expect(isGltfFile({ name: 'cidade.glb' })).toBe(true)
    expect(isGltfFile({ name: 'cena.gltf' })).toBe(true)
    expect(isModelFile({ name: 'cidade.glb' })).toBe(true)
    expect(detectModelFormat({ name: 'cidade.glb' })).toBe('glb')
  })

  it('cria ObjectURL e assetId para FBX válido', async () => {
    URL.createObjectURL = vi.fn().mockReturnValue('blob:test-fbx')
    const file = new File(['fake'], 'dungeon.fbx', { type: 'application/octet-stream' })
    const meta = await importFbxFile(file)

    expect(meta.format).toBe('fbx')
    expect(meta.name).toBe('dungeon.fbx')
    expect(meta.objectUrl).toBe('blob:test-fbx')
    expect(meta.assetId).toBeTruthy()
    expect(meta.scale).toBe(0.01)
    expect(URL.createObjectURL).toHaveBeenCalled()
  })

  it('importa GLB com scale 1', async () => {
    URL.createObjectURL = vi.fn().mockReturnValue('blob:test-glb')
    const file = new File(['fake'], 'cidade.glb', { type: 'model/gltf-binary' })
    const meta = await importModelFile(file)

    expect(meta.format).toBe('glb')
    expect(meta.name).toBe('cidade.glb')
    expect(meta.objectUrl).toBe('blob:test-glb')
    expect(meta.scale).toBe(1)
  })

  it('rejeita arquivo sem .fbx em importFbxFile', async () => {
    const file = new File(['x'], 'scene.glb')
    await expect(importFbxFile(file)).rejects.toThrow(/fbx/i)
  })

  it('rejeita formato estranho em importModelFile', async () => {
    const file = new File(['x'], 'scene.obj')
    await expect(importModelFile(file)).rejects.toThrow(/fbx|glb|gltf/i)
  })


  it('revoga ObjectURL', async () => {
    URL.createObjectURL = vi.fn().mockReturnValue('blob:to-revoke')
    URL.revokeObjectURL = vi.fn()
    const file = new File(['x'], 'a.fbx')
    const meta = await importFbxFile(file)
    revokeAssetUrl(meta.objectUrl)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:to-revoke')
  })

  it('valida imagem', () => {
    expect(isImageFile({ name: 'orc.png', type: 'image/png' })).toBe(true)
    expect(isImageFile({ name: 'hero.JPG', type: '' })).toBe(true)
    expect(isImageFile({ name: 'mapa.fbx', type: '' })).toBe(false)
  })

  it('cria ObjectURL e assetId para imagem válida', async () => {
    URL.createObjectURL = vi.fn().mockReturnValue('blob:test-img')
    const file = new File(['fake'], 'goblin.webp', { type: 'image/webp' })
    const meta = await importImageFile(file)

    expect(meta.format).toBe('image')
    expect(meta.name).toBe('goblin.webp')
    expect(meta.objectUrl).toBe('blob:test-img')
    expect(meta.assetId).toBeTruthy()
  })

  it('resolve assetId após import', async () => {
    URL.createObjectURL = vi
      .fn()
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:resolved')
    const file = new File(['img'], 'token.png', { type: 'image/png' })
    const meta = await importImageFile(file)
    revokeAssetUrl(meta.objectUrl)
    const url = await resolveAssetUrl(meta.assetId)
    expect(url).toBe('blob:resolved')
  })

  it('hidrata ambiente e tokens a partir dos assetIds', async () => {
    URL.createObjectURL = vi
      .fn()
      .mockReturnValueOnce('blob:map')
      .mockReturnValueOnce('blob:sprite')
      .mockReturnValueOnce('blob:map-hydrated')
      .mockReturnValueOnce('blob:sprite-hydrated')

    const map = await importFbxFile(new File(['m'], 'map.fbx'))
    const sprite = await importImageFile(new File(['s'], 'npc.png', { type: 'image/png' }))
    revokeAllAssetUrls()

    const env = await hydrateEnvironment({
      format: 'fbx',
      name: map.name,
      assetId: map.assetId,
      objectUrl: null
    })
    const objects = await hydrateObjects([
      {
        id: 't1',
        properties: {
          name: 'Goblin',
          imageAssetId: sprite.assetId,
          imageUrl: null
        }
      }
    ])

    expect(env.objectUrl).toBeTruthy()
    expect(objects[0].properties.imageUrl).toBeTruthy()
  })
})
