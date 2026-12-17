import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { SkeletonUtils } from 'three-stdlib'
import { detectModelFormat } from '../services/assetService'
import { isEmbeddedSkyMesh, prepareFbxScene } from '../utils/fbxSceneUtils'

/**
 * LoadingManager com URLModifier só para este carregamento (não mexe no global).
 * @param {Record<string, string>|null|undefined} textureMap
 */
function createTextureAwareManager(textureMap) {
  const manager = new THREE.LoadingManager()
  if (!textureMap || !Object.keys(textureMap).length) return manager

  const lookup = new Map()
  for (const [key, url] of Object.entries(textureMap)) {
    if (!key || !url) continue
    const lower = String(key).toLowerCase()
    lookup.set(lower, url)
    const base = String(key).split(/[/\\]/).pop().toLowerCase()
    if (base) lookup.set(base, url)
  }

  manager.setURLModifier((url) => {
    try {
      const raw = decodeURIComponent(String(url).split('?')[0])
      const base = raw.split(/[/\\]/).pop().toLowerCase()
      if (lookup.has(base)) return lookup.get(base)
      if (lookup.has(raw.toLowerCase())) return lookup.get(raw.toLowerCase())
      // Caminhos relativos tipo "textures/Foo.png"
      const parts = raw.replace(/\\/g, '/').split('/')
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        const slice = parts.slice(i).join('/').toLowerCase()
        if (lookup.has(slice)) return lookup.get(slice)
      }
    } catch {
      /* ignore */
    }
    return url
  })
  return manager
}

function usePreparedScene(root, { hideSky, forceLit = true, doubleSide = true }) {
  const scene = useMemo(() => {
    if (!root) return null
    const cloned = SkeletonUtils.clone(root)
    prepareFbxScene(cloned, { hideSky, forceLit, doubleSide })
    return cloned
  }, [root, hideSky, forceLit, doubleSide])

  useEffect(() => {
    if (!scene || !hideSky) return undefined
    scene.traverse((child) => {
      if (child.isMesh && isEmbeddedSkyMesh(child, scene)) {
        child.visible = false
        child.castShadow = false
        child.receiveShadow = false
      }
    })
  }, [scene, hideSky])

  useEffect(() => {
    if (!scene) return undefined
    return () => {
      scene.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose?.()
          const mats = Array.isArray(child.material) ? child.material : [child.material]
          mats.forEach((m) => m?.dispose?.())
        }
      })
    }
  }, [scene])

  return scene
}

function useAnimationDriver(root, clips, animation) {
  const mixerRef = useRef(null)
  const actionRef = useRef(null)
  const [clipNames, setClipNames] = useState([])
  const [missingMap, setMissingMap] = useState(false)

  useEffect(() => {
    if (!root) return undefined
    let hasMap = false
    root.traverse((child) => {
      if (!child.isMesh) return
      const mats = Array.isArray(child.material) ? child.material : [child.material]
      for (const m of mats) {
        if (m?.map) hasMap = true
      }
    })
    setMissingMap(!hasMap)

    const list = Array.isArray(clips) ? clips : []
    setClipNames(list.map((c) => c.name).filter(Boolean))

    if (!list.length) {
      mixerRef.current = null
      actionRef.current = null
      return undefined
    }

    const mixer = new THREE.AnimationMixer(root)
    mixerRef.current = mixer

    const preferred =
      animation?.clip && list.find((c) => c.name === animation.clip)
    const clip = preferred || list[0]
    const action = mixer.clipAction(clip)
    actionRef.current = action

    const shouldPlay = animation?.playing !== false
    const loop = animation?.loop !== false
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity)
    action.clampWhenFinished = !loop
    if (shouldPlay) action.reset().play()
    else action.stop()

    return () => {
      mixer.stopAllAction()
      mixerRef.current = null
      actionRef.current = null
    }
  }, [
    root,
    clips,
    animation?.clip,
    animation?.playing,
    animation?.loop
  ])

  useFrame((_, delta) => {
    mixerRef.current?.update(delta)
  })

  return { clipNames, missingMap }
}

/**
 * Carrega FBX com FBXLoader + LoadingManager próprio (textureMap confiável).
 */
function FbxPrimitive({ objectUrl, hideSky, textureMap, animation, onMeta }) {
  const [fbxRoot, setFbxRoot] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const texKey = textureMap
    ? Object.entries(textureMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}=${v}`)
        .join('|')
    : ''

  useEffect(() => {
    if (!objectUrl) {
      setFbxRoot(null)
      return undefined
    }

    let cancelled = false
    setLoadError(null)
    setFbxRoot(null)

    const manager = createTextureAwareManager(textureMap)
    const loader = new FBXLoader(manager)

    loader.load(
      objectUrl,
      (group) => {
        if (cancelled) {
          group.traverse((child) => {
            if (child.isMesh) {
              child.geometry?.dispose?.()
              const mats = Array.isArray(child.material)
                ? child.material
                : [child.material]
              mats.forEach((m) => m?.dispose?.())
            }
          })
          return
        }
        setFbxRoot(group)
      },
      undefined,
      (err) => {
        if (cancelled) return
        console.error('FBX load failed:', err)
        setLoadError(err)
        setFbxRoot(null)
      }
    )

    return () => {
      cancelled = true
    }
  }, [objectUrl, texKey])

  const scene = usePreparedScene(fbxRoot, { hideSky })
  const clips = fbxRoot?.animations || []
  const meta = useAnimationDriver(scene, clips, animation)

  useEffect(() => {
    onMeta?.(meta)
  }, [meta.clipNames, meta.missingMap, onMeta])

  if (loadError || !scene) return null
  return <primitive object={scene} />
}

function GltfPrimitive({ objectUrl, hideSky, animation, onMeta }) {
  const gltf = useGLTF(objectUrl)
  const scene = usePreparedScene(gltf.scene, { hideSky })
  const clips = gltf?.animations || []
  const meta = useAnimationDriver(scene, clips, animation)

  useEffect(() => {
    onMeta?.(meta)
  }, [meta.clipNames, meta.missingMap, onMeta])

  if (!scene) return null
  return <primitive object={scene} />
}

/**
 * Carrega FBX ou GLB/GLTF já resolvido (blob/http).
 * @param {{
 *   objectUrl: string,
 *   format?: string|null,
 *   name?: string,
 *   hideSky?: boolean,
 *   textureMap?: Record<string, string>|null,
 *   animation?: { clip?: string, playing?: boolean, loop?: boolean }|null,
 *   onMeta?: (meta: { clipNames: string[], missingMap: boolean }) => void
 * }} props
 */
export function ModelPrimitive({
  objectUrl,
  format = null,
  name = '',
  hideSky = false,
  textureMap = null,
  animation = null,
  onMeta
}) {
  const kind = detectModelFormat(format || name || objectUrl)
  const texKey = textureMap
    ? Object.keys(textureMap).sort().join('|')
    : ''

  if (kind === 'glb' || kind === 'gltf') {
    return (
      <GltfPrimitive
        key={`${objectUrl}|${texKey}`}
        objectUrl={objectUrl}
        hideSky={hideSky}
        animation={animation}
        onMeta={onMeta}
      />
    )
  }

  return (
    <FbxPrimitive
      key={`${objectUrl}|${texKey}`}
      objectUrl={objectUrl}
      hideSky={hideSky}
      textureMap={textureMap}
      animation={animation}
      onMeta={onMeta}
    />
  )
}

export default ModelPrimitive
