import { describe, expect, it } from 'vitest'
import {
  applyActiveSprite,
  createSpriteVariant,
  ensureSpriteVariants,
  stripSpriteUrls
} from '../utils/spriteVariants'

describe('spriteVariants', () => {
  it('cria variante com enables opcional', () => {
    const v = createSpriteVariant({
      label: 'Armado',
      imageUrl: 'blob:a',
      imageAssetId: 'id-a',
      enables: 'armed'
    })
    expect(v.label).toBe('Armado')
    expect(v.enables).toBe('armed')
    expect(v.id).toBeTruthy()
  })

  it('migra token antigo sem spriteVariants', () => {
    const props = ensureSpriteVariants({
      name: 'Hero',
      imageUrl: 'blob:old',
      imageAssetId: 'old-id',
      imageName: 'hero.png'
    })
    expect(props.spriteVariants).toHaveLength(1)
    expect(props.activeSpriteId).toBe(props.spriteVariants[0].id)
    expect(props.imageUrl).toBe('blob:old')
  })

  it('aplica variante ativa e espelha imageUrl / activeEnables', () => {
    const idle = createSpriteVariant({ label: 'Idle', imageUrl: 'blob:1', imageAssetId: '1' })
    const armed = createSpriteVariant({
      label: 'Rifle',
      imageUrl: 'blob:2',
      imageAssetId: '2',
      enables: 'armed'
    })
    const next = applyActiveSprite(
      { spriteVariants: [idle, armed], activeSpriteId: idle.id },
      armed.id
    )
    expect(next.imageUrl).toBe('blob:2')
    expect(next.imageAssetId).toBe('2')
    expect(next.activeEnables).toBe('armed')
    expect(next.activeSpriteId).toBe(armed.id)
  })

  it('strip remove ObjectURLs das variantes', () => {
    const idle = createSpriteVariant({ label: 'Idle', imageUrl: 'blob:1', imageAssetId: '1' })
    const stripped = stripSpriteUrls({
      imageUrl: 'blob:1',
      imageAssetId: '1',
      spriteVariants: [idle]
    })
    expect(stripped.imageUrl).toBeNull()
    expect(stripped.spriteVariants[0].imageUrl).toBeNull()
    expect(stripped.spriteVariants[0].imageAssetId).toBe('1')
  })
})
