import React, { useMemo, useRef } from 'react'
import { Html, Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useGameStore } from '../stores/gameStore'

function WaypointMarker({ waypoint, onGo }) {
  const glowRef = useRef(null)
  const pulse = useRef(0)

  useFrame((_, dt) => {
    pulse.current += dt
    if (!glowRef.current) return
    const s = 1 + Math.sin(pulse.current * 2.4) * 0.12
    glowRef.current.scale.setScalar(s)
  })

  const label = waypoint.name || 'Local'
  const x = waypoint.position?.x || 0
  const z = waypoint.position?.z || 0
  /** Altura da bola: um pouco acima do olhar pra ficar fácil de achar */
  const ballY = 2.15

  return (
    <group position={[x, 0, z]}>
      {/* Disco no chão */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.28, 0.48, 32]} />
        <meshBasicMaterial color="#4db8d9" transparent opacity={0.7} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.28, 28]} />
        <meshBasicMaterial color="#1a4a5c" transparent opacity={0.45} depthWrite={false} />
      </mesh>

      {/* Haste */}
      <mesh position={[0, ballY / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.045, ballY, 10]} />
        <meshStandardMaterial
          color="#6ec8e0"
          emissive="#1f6074"
          emissiveIntensity={0.35}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Bola marcadora */}
      <group
        position={[0, ballY, 0]}
        onClick={(event) => {
          event.stopPropagation()
          onGo?.(waypoint.id)
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
        }}
      >
        <mesh ref={glowRef}>
          <sphereGeometry args={[0.22, 24, 24]} />
          <meshStandardMaterial
            color="#9adced"
            emissive="#3aa8c8"
            emissiveIntensity={0.85}
            roughness={0.35}
            metalness={0.1}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.34, 20, 20]} />
          <meshBasicMaterial color="#7fd4ef" transparent opacity={0.18} depthWrite={false} />
        </mesh>
      </group>

      {/* Texto acima da bola */}
      <Billboard position={[0, ballY + 0.55, 0]} follow lockX={false} lockY={false} lockZ={false}>
        <Html center distanceFactor={8} occlude={false} style={{ pointerEvents: 'none' }}>
          <div className="waypoint-label" title={label}>
            {label}
          </div>
        </Html>
      </Billboard>
    </group>
  )
}

/**
 * Marcadores 3D dos waypoints: haste + bola + nome.
 */
export function MapWaypoints() {
  const waypoints = useGameStore((state) => state.currentRoom?.map?.waypoints)
  const goToWaypoint = useGameStore((state) => state.goToWaypoint)

  const list = useMemo(
    () => (Array.isArray(waypoints) ? waypoints : []),
    [waypoints]
  )

  if (list.length === 0) return null

  return (
    <group>
      {list.map((wp) => (
        <WaypointMarker
          key={wp.id}
          waypoint={wp}
          onGo={(id) => {
            if (document.pointerLockElement) document.exitPointerLock?.()
            goToWaypoint(id)
          }}
        />
      ))}
    </group>
  )
}

export default MapWaypoints
