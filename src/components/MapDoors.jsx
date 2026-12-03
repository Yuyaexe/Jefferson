import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'

/** rad/s — ~1.6s pra abrir/fechar ~90° */
const OPEN_SPEED = 1.05

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

function DoorBounds({ target }) {
  const helper = useMemo(() => {
    const box = new THREE.BoxHelper(target, '#c9a227')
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

/**
 * Porta procedural (folha + batente) com dobradiça animada.
 */
function DoorMesh({
  id,
  position,
  rotation,
  properties,
  selected,
  focused,
  onGroupRef
}) {
  const groupRef = useRef(null)
  const leafPivotRef = useRef(null)
  const [rootObject, setRootObject] = useState(null)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const tokenDragging = useGameStore((state) => state.ui?.tokenDragging)
  const doorDragging = useGameStore((state) => state.ui?.doorDragging)
  const selectToken = useGameStore((state) => state.selectToken)

  const width = Number(properties?.width) || 1.1
  const height = Number(properties?.height) || 2.2
  const thickness = Number(properties?.thickness) || 0.08
  const hinge = properties?.hinge === 'right' ? 'right' : 'left'
  const openAngle = Number(properties?.openAngle) || Math.PI * 0.92
  const openAmount = Number.isFinite(properties?.openAmount)
    ? clamp01(Number(properties.openAmount))
    : properties?.open
      ? 1
      : 0
  const color = properties?.color || '#6b4f3a'
  const frameColor = properties?.frameColor || '#3d2e24'
  const frameThick = 0.08
  const frameDepth = Math.max(0.14, thickness + 0.06)
  const isDragging = doorDragging === id

  const hingeSign = hinge === 'right' ? 1 : -1
  const targetLeafY = hingeSign * openAngle * openAmount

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
  }, [
    position?.x,
    position?.y,
    position?.z,
    rotation?.x,
    rotation?.y,
    rotation?.z,
    showEditor,
    selected,
    tokenDragging
  ])

  useLayoutEffect(() => {
    const pivot = leafPivotRef.current
    if (!pivot) return
    // Dobradiça na borda: pivot no batente, folha offsetada
    pivot.position.set(hingeSign * (width / 2), 0, 0)
  }, [hingeSign, width])

  useFrame((_, delta) => {
    const pivot = leafPivotRef.current
    if (!pivot) return
    if (isDragging) {
      pivot.rotation.y = targetLeafY
      return
    }
    const dt = Math.min(delta, 0.05)
    const current = pivot.rotation.y
    const diff = targetLeafY - current
    if (Math.abs(diff) < 0.0008) {
      pivot.rotation.y = targetLeafY
      return
    }
    const step = Math.sign(diff) * OPEN_SPEED * dt
    pivot.rotation.y =
      Math.abs(step) >= Math.abs(diff) ? targetLeafY : current + step
  })

  const handlePointerDown = (event) => {
    if (showEditor) {
      event.stopPropagation()
      selectToken(id)
      return
    }
    event.stopPropagation()
  }

  const handleClick = (event) => {
    event.stopPropagation()
  }

  return (
    <>
      <group
        ref={setGroupRef}
        userData={{
          editorPick: 'door',
          editorPickId: id,
          interactable: true,
          interactId: id,
          interactType: 'door'
        }}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
      >
        {/* Batente: laterais + travessa */}
        <mesh
          position={[-(width / 2 + frameThick / 2), height / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[frameThick, height + frameThick, frameDepth]} />
          <meshStandardMaterial color={frameColor} roughness={0.85} metalness={0.05} />
        </mesh>
        <mesh
          position={[width / 2 + frameThick / 2, height / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[frameThick, height + frameThick, frameDepth]} />
          <meshStandardMaterial color={frameColor} roughness={0.85} metalness={0.05} />
        </mesh>
        <mesh
          position={[0, height + frameThick / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width + frameThick * 2, frameThick, frameDepth]} />
          <meshStandardMaterial color={frameColor} roughness={0.85} metalness={0.05} />
        </mesh>

        {/* Folha — pivô na dobradiça */}
        <group ref={leafPivotRef}>
          <mesh
            position={[-hingeSign * (width / 2), height / 2, 0]}
            castShadow
            receiveShadow
            userData={{
              interactable: true,
              interactId: id,
              interactType: 'door'
            }}
          >
            <boxGeometry args={[width, height, thickness]} />
            <meshStandardMaterial
              color={focused && !showEditor ? '#8a6548' : color}
              roughness={0.7}
              metalness={0.08}
              emissive={focused && !showEditor ? '#3a2818' : '#000000'}
              emissiveIntensity={focused && !showEditor ? 0.35 : 0}
            />
          </mesh>
          {/* Maçaneta */}
          <mesh
            position={[-hingeSign * (width * 0.35), height * 0.48, thickness / 2 + 0.02]}
            castShadow
            userData={{
              interactable: true,
              interactId: id,
              interactType: 'door'
            }}
          >
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshStandardMaterial color="#c9a227" metalness={0.6} roughness={0.35} />
          </mesh>
        </group>
      </group>
      {showEditor && selected && rootObject && <DoorBounds target={rootObject} />}
    </>
  )
}

/**
 * Portas do mapa (objetos type=door).
 */
export function MapDoors({ targetRef = null }) {
  const objects = useGameStore((state) => state.objects)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const focusedInteractId = useGameStore((state) => state.ui?.focusedInteractId)
  const layers = useGameStore((state) => state.ui?.layers)

  const doorsVisible = layers?.objects !== false
  const doors = useMemo(
    () =>
      (objects || []).filter(
        (obj) => obj.type === OBJECT_TYPES.DOOR && obj.visible !== false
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

  if (!doorsVisible || doors.length === 0) return null

  return (
    <>
      {doors.map((door) => (
        <DoorMesh
          key={door.id}
          id={door.id}
          position={door.position}
          rotation={door.rotation}
          properties={door.properties}
          selected={selectedTokenId === door.id}
          focused={focusedInteractId === door.id}
          onGroupRef={selectedTokenId === door.id ? handleGroupRef : undefined}
        />
      ))}
    </>
  )
}

export default MapDoors
