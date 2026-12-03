import * as THREE from 'three'

const SKY_NAME_RE =
  /\b(sky|skydome|skybox|ciel|skydome|ambiente_ceu)\b/i

/**
 * Só esconde skybox pelo nome — heurística por tamanho escondia prédios da cidade.
 * @param {THREE.Mesh} mesh
 * @param {THREE.Object3D} [_root]
 */
export function isEmbeddedSkyMesh(mesh, _root) {
  const name = `${mesh.name || ''} ${mesh.parent?.name || ''}`
  return SKY_NAME_RE.test(name)
}

function ensureMapColorSpace(texture) {
  if (!texture) return null
  texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

function colorFromMaterial(mat) {
  const hasMap = Boolean(mat?.map)
  const color = mat?.color ? mat.color.clone() : new THREE.Color('#8a8a9a')
  const isNearBlack = color.r < 0.04 && color.g < 0.04 && color.b < 0.04
  const emissive = mat?.emissive ? mat.emissive.clone() : null
  const emissiveBright =
    emissive && emissive.r + emissive.g + emissive.b > 0.08

  if (!hasMap && isNearBlack && emissiveBright) return emissive
  if (hasMap) return new THREE.Color('#ffffff')
  if (isNearBlack) return new THREE.Color('#8a8a9a')
  return color
}

/**
 * FBX de mapa costuma marcar transparent=true sem precisar → some / fica fantasma.
 * @param {THREE.Material} mat
 */
function resolveOpacityFlags(mat) {
  const opacity = typeof mat?.opacity === 'number' ? mat.opacity : 1
  const hasAlphaMap = Boolean(mat?.alphaMap)
  const reallyTransparent = opacity < 0.98 || hasAlphaMap
  return {
    opacity: reallyTransparent ? opacity : 1,
    transparent: reallyTransparent,
    depthWrite: true,
    alphaTest: hasAlphaMap ? 0.05 : mat?.alphaTest || 0
  }
}

/**
 * Converte material FBX comum em MeshStandard lit.
 * @param {THREE.Material | null | undefined} mat
 * @param {{ forceLit?: boolean, doubleSide?: boolean }} [options]
 */
export function toLitStandardMaterial(mat, options = {}) {
  const forceLit = options.forceLit === true
  const doubleSide = options.doubleSide !== false

  if (!mat) {
    return new THREE.MeshStandardMaterial({
      color: '#8a8a9a',
      roughness: 0.7,
      metalness: 0.05,
      envMapIntensity: 0.6,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide
    })
  }

  const alreadyPbr = Boolean(mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial)
  const isUnlit = Boolean(mat.isMeshBasicMaterial || mat.lights === false)
  const isLegacyLit = Boolean(
    mat.isMeshPhongMaterial || mat.isMeshLambertMaterial || mat.isMeshToonMaterial
  )
  const shouldRebuild = forceLit || isUnlit || isLegacyLit || !alreadyPbr
  const opacityFlags = resolveOpacityFlags(mat)
  const side = doubleSide ? THREE.DoubleSide : mat.side ?? THREE.FrontSide

  if (!shouldRebuild && alreadyPbr) {
    if (mat.map) ensureMapColorSpace(mat.map)
    const albedo = colorFromMaterial(mat)
    if (mat.color) mat.color.copy(albedo)
    if (mat.emissive) mat.emissive.setRGB(0, 0, 0)
    if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0
    if ('roughness' in mat && (mat.roughness === undefined || mat.roughness == null)) {
      mat.roughness = 0.7
    }
    if ('metalness' in mat && (mat.metalness === undefined || mat.metalness == null)) {
      mat.metalness = 0.05
    }
    if (
      'envMapIntensity' in mat &&
      (mat.envMapIntensity === undefined || mat.envMapIntensity == null)
    ) {
      mat.envMapIntensity = 0.6
    }
    mat.transparent = opacityFlags.transparent
    mat.opacity = opacityFlags.opacity
    mat.depthWrite = opacityFlags.depthWrite
    if ('alphaTest' in mat) mat.alphaTest = opacityFlags.alphaTest
    mat.side = side
    mat.toneMapped = true
    mat.visible = true
    mat.needsUpdate = true
    return mat
  }

  const next = new THREE.MeshStandardMaterial({
    map: ensureMapColorSpace(mat.map || null),
    color: colorFromMaterial(mat),
    roughness:
      typeof mat.roughness === 'number'
        ? mat.roughness
        : typeof mat.shininess === 'number'
          ? THREE.MathUtils.clamp(1 - mat.shininess / 100, 0.3, 0.95)
          : 0.65,
    metalness: typeof mat.metalness === 'number' ? mat.metalness : 0.05,
    transparent: opacityFlags.transparent,
    opacity: opacityFlags.opacity,
    alphaTest: opacityFlags.alphaTest,
    side,
    alphaMap: mat.alphaMap || null,
    normalMap: mat.normalMap || null,
    aoMap: mat.aoMap || null,
    roughnessMap: mat.roughnessMap || null,
    metalnessMap: mat.metalnessMap || null,
    lightMap: mat.lightMap || null,
    lightMapIntensity: typeof mat.lightMapIntensity === 'number' ? mat.lightMapIntensity : 1,
    vertexColors: Boolean(mat.vertexColors),
    flatShading: Boolean(mat.flatShading),
    envMapIntensity: 0.65,
    toneMapped: true,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
    depthWrite: opacityFlags.depthWrite,
    depthTest: true
  })

  if (mat.name) next.name = mat.name
  if (mat !== next && typeof mat.dispose === 'function' && mat.userData?.__rpgOwned) {
    mat.dispose()
  }
  next.userData.__rpgOwned = true
  next.visible = true
  next.needsUpdate = true
  return next
}

/**
 * Corrige materiais FBX e habilita sombras.
 * @param {THREE.Object3D} root
 * @param {{ hideSky?: boolean, forceLit?: boolean, doubleSide?: boolean }} [options]
 */
export function prepareFbxScene(root, options = {}) {
  const hideSky = options.hideSky !== false
  const forceLit = options.forceLit === true
  const doubleSide = options.doubleSide !== false

  root.traverse((child) => {
    if (child.isLight) {
      child.visible = false
      return
    }

    if (!child.isMesh) return

    if (hideSky && isEmbeddedSkyMesh(child, root)) {
      child.visible = false
      child.castShadow = false
      child.receiveShadow = false
      return
    }

    child.visible = true
    child.castShadow = true
    child.receiveShadow = true
    child.frustumCulled = true
    child.layers.enable(0)

    // Normais invertidas no FBX → sem DoubleSide a face some
    child.geometry?.computeVertexNormals?.()

    const materials = Array.isArray(child.material) ? child.material : [child.material]
    const fixed = materials.map((mat) =>
      toLitStandardMaterial(mat, { forceLit, doubleSide })
    )
    child.material = Array.isArray(child.material) ? fixed : fixed[0]
  })
}
