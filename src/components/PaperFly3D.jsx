import React, { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '../stores/gameStore'

const FLY_DURATION = 1.1
const HOLD_DIST = 0.68
const START_W = 0.32
const END_SCALE = 1.9
const ASPECT = 1 / 1.414

const endPos = new THREE.Vector3()
const endQuat = new THREE.Quaternion()
const startLiftQuat = new THREE.Quaternion()
const midQuat = new THREE.Quaternion()
const camForward = new THREE.Vector3()
const faceFlip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3
}

function easeInCubic(t) {
  return t * t * t
}

function smoothstep(t) {
  return t * t * (3 - 2 * t)
}

/** Pose final: folha na frente da câmera. */
function holdPose(camera, outPos, outQuat) {
  outPos.set(0, -0.02, -HOLD_DIST).applyQuaternion(camera.quaternion).add(camera.position)
  // Alinha com a câmera; DoubleSide garante a ficha visível dos dois lados
  outQuat.copy(camera.quaternion).multiply(faceFlip)
}

function PaperFace({ url }) {
  const texture = useTexture(url)
  useEffect(() => {
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    texture.needsUpdate = true
  }, [texture])

  const h = START_W / ASPECT
  return (
    <mesh>
      <planeGeometry args={[START_W, h, 1, 1]} />
      {/* Basic = ficha sempre legível (não depende da luz da cena) */}
      <meshBasicMaterial
        map={texture}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  )
}

/**
 * Papel 3D: pega do chão (face pra cima) e vira a ficha pra câmera no voo.
 */
export function PaperFly3D() {
  const active = useGameStore((state) => state.ui?.activeInteraction)
  const objects = useGameStore((state) => state.objects)
  const setInteractionPhase = useGameStore((state) => state.setInteractionPhase)
  const closeInteraction = useGameStore((state) => state.closeInteraction)
  const clearInteraction = useGameStore((state) => state.clearInteraction)
  const setInteractionPage = useGameStore((state) => state.setInteractionPage)

  const { camera } = useThree()
  const rootRef = useRef(null)
  const wobbleRef = useRef(null)
  const progress = useRef(0)
  const mode = useRef('idle')
  const startPos = useRef(new THREE.Vector3())
  const startQuat = useRef(new THREE.Quaternion())
  const fromHoldPos = useRef(new THREE.Vector3())
  const fromHoldQuat = useRef(new THREE.Quaternion())

  const pageSrc = active?.pages?.[active.pageIndex || 0] || null
  const sourceObj = useMemo(
    () => (objects || []).find((o) => o.id === active?.objectId),
    [objects, active?.objectId]
  )

  useEffect(() => {
    if (!active?.objectId || !rootRef.current) return

    const p = sourceObj?.position || { x: 0, y: 0, z: 0 }
    startPos.current.set(p.x || 0, (p.y || 0) + 0.03, p.z || 0)

    // Deitado no chão, FACE PRA CIMA (+Z local → +Y mundo)
    // yaw leve só pra não ficar “régua perfeita”
    camera.getWorldDirection(camForward)
    const yaw = Math.atan2(camForward.x, camForward.z)
    startQuat.current.setFromEuler(new THREE.Euler(-Math.PI / 2, yaw, 0.12, 'YXZ'))

    progress.current = 0
    mode.current = 'fly-in'

    const g = rootRef.current
    g.visible = true
    g.position.copy(startPos.current)
    g.quaternion.copy(startQuat.current)
    g.scale.setScalar(1)
    if (wobbleRef.current) wobbleRef.current.rotation.set(0, 0, 0)

    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.()
    }
  }, [active?.objectId, sourceObj, camera])

  useEffect(() => {
    if (active?.phase !== 'closing') return
    if (!rootRef.current) return
    fromHoldPos.current.copy(rootRef.current.position)
    fromHoldQuat.current.copy(rootRef.current.quaternion)
    progress.current = 0
    mode.current = 'fly-out'
  }, [active?.phase])

  useEffect(() => {
    if (!active) return undefined
    const onKey = (event) => {
      if (event.code === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        if (mode.current === 'fly-out') {
          clearInteraction()
          return
        }
        closeInteraction()
        return
      }
      if (event.code === 'ArrowLeft') {
        event.preventDefault()
        setInteractionPage((active.pageIndex || 0) - 1)
      }
      if (event.code === 'ArrowRight') {
        event.preventDefault()
        setInteractionPage((active.pageIndex || 0) + 1)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [active, closeInteraction, clearInteraction, setInteractionPage])

  useFrame((_, delta) => {
    const g = rootRef.current
    const wobble = wobbleRef.current
    if (!g || !active) return
    const dt = Math.min(delta, 0.05)

    holdPose(camera, endPos, endQuat)

    if (mode.current === 'hold') {
      g.position.lerp(endPos, 1 - Math.exp(-14 * dt))
      g.quaternion.slerp(endQuat, 1 - Math.exp(-14 * dt))
      const s = THREE.MathUtils.damp(g.scale.x, END_SCALE, 10, dt)
      g.scale.setScalar(s)
      if (wobble) {
        wobble.rotation.x = THREE.MathUtils.damp(wobble.rotation.x, 0, 10, dt)
        wobble.rotation.y = THREE.MathUtils.damp(wobble.rotation.y, 0, 10, dt)
        wobble.rotation.z = THREE.MathUtils.damp(wobble.rotation.z, 0, 10, dt)
      }
      return
    }

    progress.current = Math.min(1, progress.current + dt / FLY_DURATION)
    const raw = progress.current

    if (mode.current === 'fly-in') {
      const t = easeOutCubic(raw)
      const turn = smoothstep(Math.min(1, raw / 0.55)) // vira a face cedo no voo

      g.position.lerpVectors(startPos.current, endPos, t)
      g.position.y += Math.sin(Math.PI * t) * 0.48

      // 1) levanta mantendo face visível  2) alinha com a câmera
      startLiftQuat.copy(startQuat.current)
      midQuat.copy(startQuat.current).slerp(endQuat, turn)
      g.quaternion.copy(midQuat).slerp(endQuat, smoothstep(Math.max(0, (raw - 0.35) / 0.65)))

      g.scale.setScalar(THREE.MathUtils.lerp(1, END_SCALE, t))

      if (wobble) {
        // Oscilação leve — sem cruzar 90° (não mostra o verso)
        const fade = 1 - t
        wobble.rotation.z = Math.sin(t * Math.PI * 2) * 0.12 * fade
        wobble.rotation.x = Math.sin(t * Math.PI) * 0.18 * fade
        wobble.rotation.y = Math.sin(t * Math.PI * 1.4) * 0.1 * fade
      }

      if (raw >= 1) {
        mode.current = 'hold'
        if (wobble) wobble.rotation.set(0, 0, 0)
        if (active.phase === 'rising') setInteractionPhase('open')
      }
      return
    }

    if (mode.current === 'fly-out') {
      const t = easeInCubic(raw)
      g.position.lerpVectors(fromHoldPos.current, startPos.current, t)
      g.position.y += Math.sin(Math.PI * (1 - t)) * 0.3
      g.quaternion.slerpQuaternions(fromHoldQuat.current, startQuat.current, t)
      g.scale.setScalar(THREE.MathUtils.lerp(END_SCALE, 1, t))
      if (wobble) {
        wobble.rotation.z = Math.sin(t * Math.PI) * 0.15
        wobble.rotation.x = t * 0.2
        wobble.rotation.y = 0
      }
      if (raw >= 1) {
        g.visible = false
        clearInteraction()
      }
    }
  })

  if (!active || active.type !== 'document' || !pageSrc) return null

  return (
    <group ref={rootRef} renderOrder={40}>
      <group ref={wobbleRef}>
        <Suspense
          fallback={
            <mesh>
              <planeGeometry args={[START_W, START_W / ASPECT]} />
              <meshStandardMaterial color="#f3eee4" side={THREE.DoubleSide} />
            </mesh>
          }
        >
          <PaperFace key={pageSrc} url={pageSrc} />
        </Suspense>
      </group>
    </group>
  )
}

export default PaperFly3D
