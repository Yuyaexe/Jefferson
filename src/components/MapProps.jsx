import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFBX, Html } from '@react-three/drei'
import * as THREE from 'three'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'
import { isEmbeddedSkyMesh, prepareFbxScene } from '../utils/fbxSceneUtils'

function PropBounds({ target }) {
  const helper = useMemo(() => {
    const box = new THREE.BoxHelper(target, '#9b7cff')
    box.material.depthTest = false
    box.renderOrder = 999
    return box
  }, [target])

  useEffect(() => {
    return () => {
      helper.geometry?.dispose?.()
      helper.material?.dispose?.()
    }
  }, [helper])

  useEffect(() => {
    let raf = 0
    const tick = () => {
      helper.object = target
      helper.update()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [helper, target])

  return <primitive object={helper} />
}

function PropModel({ objectUrl, hideSky }) {
  const fbx = useFBX(objectUrl)
  const scene = useMemo(() => {
    const cloned = fbx.clone(true)
    prepareFbxScene(cloned, { hideSky, forceLit: true, doubleSide: true })
    return cloned
  }, [fbx, hideSky])

  useEffect(() => {
    if (!hideSky) return undefined
    scene.traverse((child) => {
      if (child.isMesh && isEmbeddedSkyMesh(child, scene)) {
        child.visible = false
        child.castShadow = false
        child.receiveShadow = false
      }
    })
  }, [scene, hideSky])

  useEffect(() => {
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

  return <primitive object={scene} />
}

function PropMesh({
  id,
  name,
  objectUrl,
  position,
  rotation,
  scale,
  selected,
  interactive = false,
  onGroupRef
}) {
  const groupRef = useRef(null)
  const [rootObject, setRootObject] = useState(null)
  const [hitSize, setHitSize] = useState([0.9, 0.35, 0.7])
  const [hitCenter, setHitCenter] = useState([0, 0.15, 0])
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const tokenDragging = useGameStore((state) => state.ui?.tokenDragging)
  const selectToken = useGameStore((state) => state.selectToken)
  const focusedInteractId = useGameStore((state) => state.ui?.focusedInteractId)
  const focused = interactive && focusedInteractId === id

  const setGroupRef = (node) => {
    groupRef.current = node
    setRootObject(node)
    if (selected) onGroupRef?.(node)
  }

  useEffect(() => {
    if (selected) onGroupRef?.(groupRef.current)
    return () => {
      if (selected) onGroupRef?.(null)
    }
  }, [selected, onGroupRef])

  useLayoutEffect(() => {
    const group = groupRef.current
    if (!group) return
    if (showEditor && selected && tokenDragging) return
    group.position.set(position?.x || 0, position?.y || 0, position?.z || 0)
    group.rotation.set(rotation?.x || 0, rotation?.y || 0, rotation?.z || 0)
    const sx = Number(scale?.x) || 1
    group.scale.setScalar(sx)
  }, [
    position?.x,
    position?.y,
    position?.z,
    rotation?.x,
    rotation?.y,
    rotation?.z,
    scale?.x,
    showEditor,
    selected,
    tokenDragging
  ])

  // Hitbox em espaço local (~1m no mundo), independente do tamanho do FBX
  useLayoutEffect(() => {
    if (!interactive) return
    const sx = Math.max(Number(scale?.x) || 1, 0.0001)
    setHitSize([1.1 / sx, 0.6 / sx, 0.95 / sx])
    setHitCenter([0, 0.28 / sx, 0])
  }, [interactive, scale?.x])

  const handleInteract = (event) => {
    if (showEditor) {
      event.stopPropagation()
      selectToken(id)
      return
    }
    // Fora do editor a interação fica com WorldInteract (F / clique com lock).
    // Evita abrir a ficha e impedir o pointer-lock (travava o movimento).
    if (!interactive) return
    event.stopPropagation()
  }

  if (!objectUrl) {
    return (
      <group position={[position?.x || 0, position?.y || 0, position?.z || 0]}>
        <Html center>
          <div className="map-error">Reimportar: {name || 'modelo'}</div>
        </Html>
      </group>
    )
  }

  return (
    <>
      <group
        ref={setGroupRef}
        userData={{
          editorPick: 'prop',
          editorPickId: id,
          interactive: Boolean(interactive),
          interactable: Boolean(interactive),
          interactId: interactive ? id : undefined,
          interactType: interactive ? 'document' : undefined
        }}
        onPointerDown={handleInteract}
        onClick={handleInteract}
        onPointerOver={(event) => {
          if (showEditor || !interactive) return
          event.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
        }}
      >
        <Suspense fallback={null}>
          <PropModel objectUrl={objectUrl} hideSky={false} />
        </Suspense>

        {interactive && (
          <mesh
            position={hitCenter}
            userData={{
              interactable: true,
              interactId: id,
              interactType: 'document'
            }}
          >
            <boxGeometry args={hitSize} />
            <meshBasicMaterial
              transparent
              opacity={focused ? 0.14 : 0.0}
              color={focused ? '#ffe6a3' : '#ffffff'}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
      {showEditor && selected && rootObject && <PropBounds target={rootObject} />}
    </>
  )
}

/**
 * Props FBX adicionais na cena (além do ambiente).
 * @param {{ targetRef?: React.MutableRefObject<import('three').Object3D|null> }} props
 */
export function MapProps({ targetRef = null }) {
  const objects = useGameStore((state) => state.objects)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const activeInteractionId = useGameStore((state) => state.ui?.activeInteraction?.objectId)
  const layers = useGameStore((state) => state.ui?.layers)

  const propsVisible = layers?.objects !== false
  const propsList = useMemo(
    () =>
      (objects || []).filter(
        (obj) => obj.type === OBJECT_TYPES.PROP && obj.visible !== false
      ),
    [objects]
  )

  const handleGroupRef = React.useCallback(
    (node) => {
      if (!targetRef) return
      targetRef.current = node
    },
    [targetRef]
  )

  if (!propsVisible || propsList.length === 0) return null

  return (
    <>
      {propsList.map((prop) => {
        const selected = selectedTokenId === prop.id
        const reading = activeInteractionId === prop.id
        return (
          <group key={`${prop.id}:${prop.properties?.objectUrl || prop.properties?.assetId || 'no-url'}`} visible={!reading}>
            <PropMesh
              id={prop.id}
              name={prop.properties?.name}
              objectUrl={prop.properties?.objectUrl || null}
              position={prop.position}
              rotation={prop.rotation}
              scale={prop.scale}
              selected={selected}
              interactive={Boolean(
                prop.properties?.interactive ||
                  prop.properties?.interaction ||
                  /paper[_\s-]?and[_\s-]?tablet/i.test(prop.properties?.name || '')
              )}
              onGroupRef={selected ? handleGroupRef : undefined}
            />
          </group>
        )
      })}
    </>
  )
}

export default MapProps
