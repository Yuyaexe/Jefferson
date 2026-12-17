import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Html } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OBJECT_TYPES } from '../config/game'
import { formatBytes, useFbxBlobSource } from '../hooks/useFbxBlobSource'
import { useGameStore } from '../stores/gameStore'
import { ModelPrimitive } from './ModelPrimitive'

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

function PropModel({
  objectUrl,
  assetId = null,
  format = null,
  name = '',
  hideSky,
  textureMap = null,
  animation = null,
  onMeta
}) {
  const { source, progress, bytes, fromCache, error } = useFbxBlobSource(objectUrl, {
    assetId
  })

  if (error) {
    return (
      <Html center>
        <div className="map-error">Modelo: {error}</div>
      </Html>
    )
  }

  if (!source) {
    const pct = Math.round((progress || 0) * 100)
    const recv = formatBytes(bytes.received)
    const total = formatBytes(bytes.total)
    const sizeLabel =
      recv && total ? `${recv} / ${total}` : recv ? `${recv}…` : ''
    return (
      <Html center>
        <div className="map-loading">
          {fromCache ? 'Abrindo modelo do cache…' : 'Baixando modelo…'}
          {!fromCache && sizeLabel ? ` ${sizeLabel}` : ''}
          {!fromCache && pct > 0 ? ` (${pct}%)` : ''}
        </div>
      </Html>
    )
  }

  return (
    <ModelPrimitive
      objectUrl={source}
      format={format}
      name={name}
      hideSky={hideSky}
      textureMap={textureMap}
      animation={animation}
      onMeta={onMeta}
    />
  )
}

function PropMesh({
  id,
  name,
  objectUrl,
  assetId = null,
  format = null,
  position,
  rotation,
  scale,
  selected,
  interactive = false,
  grounded = true,
  textureMap = null,
  animation = null,
  onGroupRef
}) {
  const groupRef = useRef(null)
  const dragRef = useRef(null)
  const [rootObject, setRootObject] = useState(null)
  const [hitSize, setHitSize] = useState([0.9, 0.35, 0.7])
  const [hitCenter, setHitCenter] = useState([0, 0.15, 0])
  const [animMeta, setAnimMeta] = useState({ clipNames: [], missingMap: false })
  const { gl, camera } = useThree()
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const transformMode = useGameStore((state) => state.ui?.transformMode) || 'translate'
  const tokenDragging = useGameStore((state) => state.ui?.tokenDragging)
  const selectToken = useGameStore((state) => state.selectToken)
  const setTokenDragging = useGameStore((state) => state.setTokenDragging)
  const updateObject = useGameStore((state) => state.updateObject)
  const pushUndo = useGameStore((state) => state.pushUndo)
  const focusedInteractId = useGameStore((state) => state.ui?.focusedInteractId)
  const focused = interactive && focusedInteractId === id
  const groundDrag = showEditor && selected && transformMode === 'translate'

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
    if (!interactive) return
    event.stopPropagation()
  }

  /** Arrastar o modelo no chão (XZ) — frente/trás/lados sem gizmo */
  const handleGroundPointerDown = (event) => {
    if (!groundDrag) {
      handleInteract(event)
      return
    }
    if (event.button !== 0) return
    event.stopPropagation()
    selectToken(id)

    const hit = event.ray?.intersectPlane(FLOOR_PLANE, HIT_POINT)
    if (!hit) return

    const startPos = {
      x: Number(position?.x) || 0,
      y: grounded !== false ? Number(position?.y) || 0 : Number(position?.y) || 0,
      z: Number(position?.z) || 0
    }
    dragRef.current = {
      offsetX: HIT_POINT.x - startPos.x,
      offsetZ: HIT_POINT.z - startPos.z,
      startPos: { ...startPos },
      moved: false
    }
    setTokenDragging(true)
    pushUndo({
      type: 'object-transform',
      objectId: id,
      before: { position: { ...startPos } }
    })

    const onMove = (ev) => {
      const drag = dragRef.current
      if (!drag) return
      const rect = gl.domElement.getBoundingClientRect()
      const ndc = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1
      )
      const raycaster = new THREE.Raycaster()
      raycaster.setFromCamera(ndc, camera)
      if (!raycaster.ray.intersectPlane(FLOOR_PLANE, HIT_POINT)) return
      drag.moved = true
      const next = {
        x: HIT_POINT.x - drag.offsetX,
        y: drag.startPos.y,
        z: HIT_POINT.z - drag.offsetZ
      }
      if (groupRef.current) {
        groupRef.current.position.set(next.x, next.y, next.z)
      }
      updateObject(id, { position: next })
    }

    const onUp = () => {
      dragRef.current = null
      setTokenDragging(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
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
        onPointerDown={handleGroundPointerDown}
        onClick={(event) => {
          if (groundDrag) {
            event.stopPropagation()
            return
          }
          handleInteract(event)
        }}
        onPointerOver={(event) => {
          if (groundDrag) {
            document.body.style.cursor = 'grab'
            return
          }
          if (showEditor || !interactive) return
          event.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
        }}
      >
        <Suspense fallback={null}>
          <PropModel
            objectUrl={objectUrl}
            assetId={assetId}
            format={format}
            name={name}
            hideSky={false}
            textureMap={textureMap}
            animation={animation}
            onMeta={setAnimMeta}
          />
        </Suspense>

        {showEditor && selected && animMeta.missingMap && (
          <Html center position={[0, 1.2, 0]}>
            <div className="map-error" style={{ fontSize: 11, maxWidth: 180 }}>
              Sem textura — importe .glb ou FBX+PNG/JPG/zip
            </div>
          </Html>
        )}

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
              grounded={prop.properties?.grounded !== false}
              interactive={Boolean(
                prop.properties?.interactive ||
                  prop.properties?.interaction ||
                  /paper[_\s-]?and[_\s-]?tablet/i.test(prop.properties?.name || '')
              )}
              textureMap={prop.properties?.textureMap || null}
              animation={
                prop.properties?.animation || {
                  playing: true,
                  loop: true
                }
              }
              onGroupRef={selected ? handleGroupRef : undefined}
            />
          </group>
        )
      })}
    </>
  )
}

export default MapProps
