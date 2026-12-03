/**
 * Variantes de sprite de um token (poses / skins / estados).
 * A imagem ativa fica espelhada em properties.imageUrl para o mapa.
 */

export function createSpriteVariant({
  label = 'Sprite',
  imageUrl = null,
  imageName = null,
  imageMime = null,
  imageAssetId = null,
  enables = null
} = {}) {
  const tag = enables != null && String(enables).trim() ? String(enables).trim() : null
  return {
    id: crypto.randomUUID(),
    label: String(label || 'Sprite').trim() || 'Sprite',
    imageUrl: imageUrl || null,
    imageName: imageName || null,
    imageMime: imageMime || null,
    imageAssetId: imageAssetId || null,
    enables: tag
  }
}

/**
 * Garante spriteVariants a partir da imagem atual (tokens antigos).
 */
export function ensureSpriteVariants(properties = {}) {
  const existing = Array.isArray(properties.spriteVariants) ? properties.spriteVariants : []
  if (existing.length > 0) {
    return {
      ...properties,
      spriteVariants: existing,
      activeSpriteId: properties.activeSpriteId || existing[0].id,
      activeEnables:
        properties.activeEnables !== undefined
          ? properties.activeEnables
          : existing.find((v) => v.id === (properties.activeSpriteId || existing[0].id))?.enables ||
            null
    }
  }

  if (!properties.imageUrl && !properties.imageAssetId) {
    return {
      ...properties,
      spriteVariants: [],
      activeSpriteId: null,
      activeEnables: null
    }
  }

  const first = createSpriteVariant({
    label: 'Padrão',
    imageUrl: properties.imageUrl,
    imageName: properties.imageName,
    imageMime: properties.imageMime,
    imageAssetId: properties.imageAssetId,
    enables: properties.activeEnables || null
  })

  return {
    ...properties,
    spriteVariants: [first],
    activeSpriteId: first.id,
    activeEnables: first.enables
  }
}

/**
 * Aplica a variante ativa nas fields de imagem do token.
 */
export function applyActiveSprite(properties, variantId) {
  const base = ensureSpriteVariants(properties)
  const variants = base.spriteVariants
  if (!variants.length) return base

  const active =
    variants.find((v) => v.id === variantId) ||
    variants.find((v) => v.id === base.activeSpriteId) ||
    variants[0]

  return {
    ...base,
    activeSpriteId: active.id,
    imageUrl: active.imageUrl || null,
    imageName: active.imageName || null,
    imageMime: active.imageMime || null,
    imageAssetId: active.imageAssetId || null,
    activeEnables: active.enables || null,
    spriteVariants: variants
  }
}

export function collectSpriteUrls(properties = {}) {
  const urls = new Set()
  if (properties.imageUrl) urls.add(properties.imageUrl)
  for (const variant of properties.spriteVariants || []) {
    if (variant?.imageUrl) urls.add(variant.imageUrl)
  }
  return [...urls]
}

export function stripSpriteUrls(properties = {}) {
  const variants = Array.isArray(properties.spriteVariants)
    ? properties.spriteVariants.map((v) => ({
        ...v,
        imageUrl: null
      }))
    : properties.spriteVariants

  return {
    ...properties,
    imageUrl: null,
    spriteVariants: variants
  }
}
