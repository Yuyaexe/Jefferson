import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { OBJECT_TYPES } from '../config/game'
import { getSmokePreset } from '../config/smokePresets'
import { useGameStore } from '../stores/gameStore'

function makeSmokeTexture() {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30)
  g.addColorStop(0, 'rgba(255,255,255,0.9)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.35)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

let cachedTex = null
function getTex() {
  if (!cachedTex) cachedTex = makeSmokeTexture()
  return cachedTex
}

function LocalSmoke({
  id,
  position,
  rotation,
  smokeType = 'cinza',
  color,
  intensity,
  size,
  selected,
  onGroupRef
}) {
  const groupRef = useRef(null)
  const pointsRef = useRef(null)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const tokenDragging = useGameStore((state) => state.ui?.tokenDragging)
  const selectToken = useGameStore((state) => state.selectToken)

  const preset = getSmokePreset(smokeType)
  const amount = Math.max(0.08, Math.min(1, Number(intensity ?? preset.intensity) || 0.55))
  const sizeMul = Math.max(0.2, Number(size ?? preset.size) || 1)
  const count = Math.floor(50 + amount * 130)
  const spread = (preset.id === 'nevoa' ? 3.4 : 2.2) * sizeMul
  const height = (preset.id === 'nevoa' ? 1.6 : 3.5) * sizeMul
  const rise = Number(preset.rise) || 0.85
  const baseOpacity = Number(preset.opacity) || 0.4
  const particleSize = Number(preset.particleSize) || 1.15
  const tint = color || preset.color
  const blending =
    preset.blending === 'additive' ? THREE.AdditiveBlending : THREE.NormalBlending

  const { positions, velocities } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const vel = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * spread
      pos[i * 3 + 1] = Math.random() * height
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread
      vel[i * 3] = (Math.random() - 0.5) * 0.22
      vel[i * 3 + 1] = 0.15 + Math.random() * 0.45
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.22
    }
    return { positions: pos, velocities: vel }
  }, [count, spread, height])

  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return g
  }, [positions])

  const map = useMemo(() => getTex(), [])

  const setGroupRef = (node) => {
    groupRef.current = node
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
    group.position.set(position?.x || 0, position?.y || 0.5, position?.z || 0)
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

  useFrame((_, delta) => {
    const pts = pointsRef.current
    if (!pts) return
    const arr = pts.geometry.attributes.position.array
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] += velocities[i * 3] * delta
      arr[i * 3 + 1] += velocities[i * 3 + 1] * amount * rise * delta
      arr[i * 3 + 2] += velocities[i * 3 + 2] * delta
      if (arr[i * 3 + 1] > height) {
        arr[i * 3] = (Math.random() - 0.5) * spread
        arr[i * 3 + 1] = 0
        arr[i * 3 + 2] = (Math.random() - 0.5) * spread
      }
    }
    pts.geometry.attributes.position.needsUpdate = true
  })

  return (
    <group
      ref={setGroupRef}
      userData={{ editorPick: 'prop', editorPickId: id }}
      onPointerDown={(event) => {
        if (!showEditor) return
        event.stopPropagation()
        selectToken(id)
      }}
    >
      <points ref={pointsRef} geometry={geom} frustumCulled={false}>
        <pointsMaterial
          map={map}
          color={tint}
          size={particleSize * (0.55 + amount * 0.9)}
          sizeAttenuation
          transparent
          opacity={baseOpacity * (0.55 + amount * 0.7)}
          depthWrite={false}
          blending={blending}
        />
      </points>
      {showEditor && (
        <mesh visible={selected}>
          <sphereGeometry args={[0.35, 12, 12]} />
          <meshBasicMaterial
            color={selected ? '#9ad0ff' : '#666'}
            wireframe
            transparent
            opacity={selected ? 0.85 : 0.25}
          />
        </mesh>
      )}
    </group>
  )
}

/**
 * Fumaças colocáveis (FX) no mapa.
 */
export function MapSmokeFx({ targetRef = null }) {
  const objects = useGameStore((state) => state.objects)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const layers = useGameStore((state) => state.ui?.layers)
  const propsVisible = layers?.objects !== false

  const list = useMemo(
    () =>
      (objects || []).filter(
        (o) => o.type === OBJECT_TYPES.FX_SMOKE && o.visible !== false
      ),
    [objects]
  )

  const handleGroupRef = React.useCallback(
    (node) => {
      if (targetRef) targetRef.current = node
    },
    [targetRef]
  )

  if (!propsVisible || list.length === 0) return null

  return (
    <>
      {list.map((fx) => (
        <LocalSmoke
          key={fx.id}
          id={fx.id}
          position={fx.position}
          rotation={fx.rotation}
          smokeType={fx.properties?.smokeType || 'cinza'}
          color={fx.properties?.color}
          intensity={fx.properties?.intensity}
          size={fx.properties?.size}
          selected={selectedTokenId === fx.id}
          onGroupRef={selectedTokenId === fx.id ? handleGroupRef : undefined}
        />
      ))}
    </>
  )
}

export default MapSmokeFx
