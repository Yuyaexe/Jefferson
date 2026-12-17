import React, { useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore, DEFAULT_ATMOSPHERE } from '../stores/gameStore'

const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const hit = new THREE.Vector3()

/**
 * Marcadores dos focos no editor: selecionar e arrastar no chão.
 */
export function MapLightMarkers() {
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const selectedLightId = useGameStore((state) => state.ui?.selectedLightId)
  const selectLight = useGameStore((state) => state.selectLight)
  const raw = useGameStore((state) => state.currentRoom?.map?.atmosphere)
  const setRoomAtmosphere = useGameStore((state) => state.setRoomAtmosphere)
  const { raycaster, camera, gl } = useThree()

  const lights = useMemo(() => {
    const atm = { ...DEFAULT_ATMOSPHERE, ...(raw || {}) }
    return Array.isArray(atm.lights) ? atm.lights.slice(0, 5) : []
  }, [raw])

  const draggingRef = useRef(null)

  if (!showEditor || lights.length === 0) return null

  const updatePosition = (id, x, z, keepY) => {
    const next = lights.map((light) => {
      if (light.id !== id) return light
      const y = keepY ?? light.position?.y ?? 4.5
      const position = { x, y, z }
      if (light.type === 'spot') {
        return {
          ...light,
          position,
          target: { x, y: 0.05, z }
        }
      }
      return { ...light, position }
    })
    setRoomAtmosphere({ lights: next, skyPreset: null })
  }

  return (
    <group>
      {lights.map((light) => {
        const pos = light.position || { x: 0, y: 4.5, z: 0 }
        const selected = selectedLightId === light.id
        const color = light.color || '#ffc080'
        return (
          <group
            key={light.id}
            position={[pos.x || 0, pos.y || 4.5, pos.z || 0]}
            userData={{ editorPick: 'light', editorPickId: light.id }}
            onPointerDown={(event) => {
              event.stopPropagation()
              selectLight(light.id)
              draggingRef.current = light.id
              event.target.setPointerCapture?.(event.pointerId)
            }}
            onPointerUp={(event) => {
              event.stopPropagation()
              draggingRef.current = null
              try {
                event.target.releasePointerCapture?.(event.pointerId)
              } catch {
                /* ignore */
              }
            }}
            onPointerMove={(event) => {
              if (draggingRef.current !== light.id) return
              event.stopPropagation()
              const rect = gl.domElement.getBoundingClientRect()
              const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
              const ny = -((event.clientY - rect.top) / rect.height) * 2 + 1
              raycaster.setFromCamera({ x: nx, y: ny }, camera)
              // Plano na altura atual do foco (Y)
              const plane = groundPlane.clone()
              plane.constant = -(pos.y || 4.5)
              if (raycaster.ray.intersectPlane(plane, hit)) {
                updatePosition(light.id, hit.x, hit.z, pos.y || 4.5)
              }
            }}
          >
            <mesh>
              <sphereGeometry args={[selected ? 0.32 : 0.24, 16, 16]} />
              <meshBasicMaterial
                color={selected ? '#9ad0ff' : color}
                transparent
                opacity={0.9}
                depthTest={false}
              />
            </mesh>
            <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.35, 0.5, 24]} />
              <meshBasicMaterial
                color={selected ? '#9ad0ff' : color}
                transparent
                opacity={0.55}
                depthTest={false}
                side={THREE.DoubleSide}
              />
            </mesh>
            {/* Haste até o chão */}
            <mesh position={[0, -(pos.y || 4.5) / 2, 0]}>
              <cylinderGeometry args={[0.03, 0.03, Math.max(0.2, pos.y || 4.5), 6]} />
              <meshBasicMaterial
                color={selected ? '#9ad0ff' : '#888'}
                transparent
                opacity={0.45}
                depthTest={false}
              />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export default MapLightMarkers
