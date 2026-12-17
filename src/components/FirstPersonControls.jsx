import React, { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from '../stores/gameStore'
import { cameraPoseRef } from '../utils/cameraPoseRef'

const MIN_SPEED = 1
const MAX_SPEED = 150
const DEFAULT_SPEED = 5
const SPEED_WHEEL_FACTOR = 1.12

const MOVE_DAMP = 10
const LOOK_DAMP = 18
const LOOK_SENSITIVITY = 0.0024
const PITCH_LIMIT = Math.PI / 2 - 0.02
/** Inclinação 360° com Q/E (rad/s) */
const ROLL_SPEED = 2.4

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function exitPointerLockFallback() {
  if (document.pointerLockElement) {
    document.exitPointerLock?.()
  }
}

function radToDeg(rad) {
  return (rad * 180) / Math.PI
}

/** Normaliza graus para -180..180 */
function wrapDeg(deg) {
  let d = deg % 360
  if (d > 180) d -= 360
  if (d < -180) d += 360
  return d
}

/**
 * Câmera livre:
 * - Mouse: yaw/pitch (sem tombar sozinho)
 * - Q / E: inclina 360° (roll)
 * - R: zera a inclinação
 * - WASD + Espaço/Ctrl: voo (com pointer lock)
 * - Modo câmera: WASD voa a câmera; Esc solta o mouse; clique no token seleciona
 * - Scroll (câmera): 1–150x
 */
export function FirstPersonControls({
  eyeHeight = 1.6,
  spawnPosition = [0, 1.6, 5],
  moveSpeed = DEFAULT_SPEED,
  onSpeedChange,
  onRotationChange
}) {
  const { camera, gl } = useThree()
  const cameraGoTo = useGameStore((state) => state.ui?.cameraGoTo)
  const placeTokenMode = useGameStore((state) => state.ui?.placeTokenMode)
  const walkTokenMode = useGameStore((state) => state.ui?.walkTokenMode)
  const tokenWalk = useGameStore((state) => state.ui?.tokenWalk)
  const tokenDragging = useGameStore((state) => state.ui?.tokenDragging)
  const doorDragging = useGameStore((state) => state.ui?.doorDragging)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const viewRole = useGameStore((state) => state.ui?.viewRole) || 'master'
  const directorPose = useGameStore((state) => state.ui?.directorPose)
  const directorId = useGameStore((state) => state.ui?.directorId)
  const currentPlayerId = useGameStore((state) => state.currentPlayer?.id)
  const selectToken = useGameStore((state) => state.selectToken)
  const clearTokenWalk = useGameStore((state) => state.clearTokenWalk)
  const setWalkTokenMode = useGameStore((state) => state.setWalkTokenMode)
  const setTransformMode = useGameStore((state) => state.setTransformMode)
  const publishDirectorPose = useGameStore((state) => state.publishDirectorPose)
  const toggleUiHidden = useGameStore((state) => state.toggleUiHidden)
  const isSpectator = viewRole === 'spectator'
  const isDirector = Boolean(directorId && currentPlayerId && directorId === currentPlayerId)

  const placeTokenModeRef = useRef(placeTokenMode)
  const walkTokenModeRef = useRef(walkTokenMode)
  const tokenDraggingRef = useRef(tokenDragging)
  const doorDraggingRef = useRef(doorDragging)
  const selectedTokenIdRef = useRef(selectedTokenId)
  const showEditorRef = useRef(showEditor)
  const lockedRef = useRef(false)
  const keysRef = useRef(new Set())
  const speedRef = useRef(moveSpeed)
  const suppressLockUntilRef = useRef(0)
  const lookDragRef = useRef(false)

  const forward = useRef(new THREE.Vector3())
  const right = useRef(new THREE.Vector3())
  const up = useRef(new THREE.Vector3())
  const worldUp = useRef(new THREE.Vector3(0, 1, 0))
  const desired = useRef(new THREE.Vector3())
  const velocity = useRef(new THREE.Vector3())

  const targetEuler = useRef({ yaw: 0, pitch: 0, roll: 0 })
  const currentEuler = useRef({ yaw: 0, pitch: 0, roll: 0 })

  const onSpeedChangeRef = useRef(onSpeedChange)
  const onRotationChangeRef = useRef(onRotationChange)
  const lastGoToTick = useRef(0)
  const lastReportedRot = useRef({ yaw: null, pitch: null, roll: null })
  const lookDirScratch = useRef(new THREE.Vector3())
  const lastDirectorPublish = useRef(0)
  const isSpectatorRef = useRef(isSpectator)
  const isDirectorRef = useRef(isDirector)
  isSpectatorRef.current = isSpectator
  isDirectorRef.current = isDirector

  const syncCameraFromEuler = (yaw, pitch, roll) => {
    camera.rotation.order = 'YXZ'
    camera.rotation.set(pitch, yaw, roll)
    camera.quaternion.setFromEuler(camera.rotation)
  }

  const reportRotation = (yaw, pitch, roll) => {
    const next = {
      yaw: Math.round(wrapDeg(radToDeg(yaw))),
      pitch: Math.round(wrapDeg(radToDeg(pitch))),
      roll: Math.round(wrapDeg(radToDeg(roll)))
    }
    const prev = lastReportedRot.current
    if (
      prev.yaw === next.yaw &&
      prev.pitch === next.pitch &&
      prev.roll === next.roll
    ) {
      return
    }
    lastReportedRot.current = next
    onRotationChangeRef.current?.(next)
  }

  useEffect(() => {
    speedRef.current = moveSpeed
  }, [moveSpeed])

  useEffect(() => {
    onSpeedChangeRef.current = onSpeedChange
  }, [onSpeedChange])

  useEffect(() => {
    onRotationChangeRef.current = onRotationChange
  }, [onRotationChange])

  useEffect(() => {
    placeTokenModeRef.current = placeTokenMode
    if (placeTokenMode && document.pointerLockElement) {
      exitPointerLockFallback()
      lockedRef.current = false
      keysRef.current.clear()
      velocity.current.set(0, 0, 0)
    }
  }, [placeTokenMode])

  useEffect(() => {
    walkTokenModeRef.current = walkTokenMode
    if (walkTokenMode && document.pointerLockElement) {
      exitPointerLockFallback()
      lockedRef.current = false
      keysRef.current.clear()
      velocity.current.set(0, 0, 0)
    }
  }, [walkTokenMode])

  useEffect(() => {
    if (tokenWalk) {
      suppressLockUntilRef.current = performance.now() + 450
      if (document.pointerLockElement) {
        exitPointerLockFallback()
        lockedRef.current = false
      }
    }
  }, [tokenWalk])

  useEffect(() => {
    showEditorRef.current = showEditor
    if (showEditor) {
      exitPointerLockFallback()
      lockedRef.current = false
      lookDragRef.current = false
      velocity.current.set(0, 0, 0)
    }
  }, [showEditor])

  useEffect(() => {
    tokenDraggingRef.current = tokenDragging
    if (tokenDragging) {
      suppressLockUntilRef.current = performance.now() + 400
      if (document.pointerLockElement) {
        exitPointerLockFallback()
        lockedRef.current = false
      }
    }
  }, [tokenDragging])

  useEffect(() => {
    doorDraggingRef.current = doorDragging
  }, [doorDragging])

  useEffect(() => {
    selectedTokenIdRef.current = selectedTokenId
    if (selectedTokenId) {
      suppressLockUntilRef.current = performance.now() + 250
      if (document.pointerLockElement) {
        exitPointerLockFallback()
        lockedRef.current = false
      }
    }
  }, [selectedTokenId])

  useEffect(() => {
    const [x, y, z] = spawnPosition
    camera.position.set(x, typeof y === 'number' ? y : eyeHeight, z)
    targetEuler.current = { yaw: 0, pitch: 0, roll: 0 }
    currentEuler.current = { yaw: 0, pitch: 0, roll: 0 }
    syncCameraFromEuler(0, 0, 0)
    reportRotation(0, 0, 0)
    velocity.current.set(0, 0, 0)
    onSpeedChangeRef.current?.(speedRef.current)
    // Só no mount — não reaplicar spawn ao trocar editor/UI
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, eyeHeight])

  useEffect(() => {
    if (isSpectator) return
    if (!cameraGoTo?.tick || cameraGoTo.tick === lastGoToTick.current) return
    lastGoToTick.current = cameraGoTo.tick

    const y = typeof cameraGoTo.y === 'number' ? cameraGoTo.y : eyeHeight
    camera.position.set(cameraGoTo.x, y, cameraGoTo.z)
    velocity.current.set(0, 0, 0)
    keysRef.current.clear()

    let yaw = 0
    let pitch = 0
    if (cameraGoTo.lookAt) {
      const dx = cameraGoTo.lookAt.x - cameraGoTo.x
      const dy = cameraGoTo.lookAt.y - y
      const dz = cameraGoTo.lookAt.z - cameraGoTo.z
      yaw = Math.atan2(-dx, -dz)
      const horiz = Math.hypot(dx, dz) || 1e-6
      pitch = clamp(Math.atan2(dy, horiz), -PITCH_LIMIT, PITCH_LIMIT)
    }

    targetEuler.current = { yaw, pitch, roll: 0 }
    currentEuler.current = { yaw, pitch, roll: 0 }
    syncCameraFromEuler(yaw, pitch, 0)
  }, [camera, cameraGoTo, eyeHeight, isSpectator])

  // Telespectador segue a câmera do diretor
  useEffect(() => {
    if (!isSpectator || !directorPose?.tick) return
    if (typeof directorPose.x !== 'number' || typeof directorPose.z !== 'number') return
    const y = typeof directorPose.y === 'number' ? directorPose.y : eyeHeight
    camera.position.set(directorPose.x, y, directorPose.z)
    velocity.current.set(0, 0, 0)
    keysRef.current.clear()

    let yaw = Number(directorPose.yaw) || 0
    let pitch = Number(directorPose.pitch) || 0
    let roll = Number(directorPose.roll) || 0
    if (directorPose.lookAt) {
      const dx = directorPose.lookAt.x - directorPose.x
      const dy = directorPose.lookAt.y - y
      const dz = directorPose.lookAt.z - directorPose.z
      yaw = Math.atan2(-dx, -dz)
      const horiz = Math.hypot(dx, dz) || 1e-6
      pitch = clamp(Math.atan2(dy, horiz), -PITCH_LIMIT, PITCH_LIMIT)
    }
    targetEuler.current = { yaw, pitch, roll }
    currentEuler.current = { yaw, pitch, roll }
    syncCameraFromEuler(yaw, pitch, roll)
  }, [camera, directorPose, eyeHeight, isSpectator])


  useLayoutEffect(() => {
    const el = gl.domElement
    el.classList.add('fp-lock-target')
    return () => {
      el.classList.remove('fp-lock-target')
      exitPointerLockFallback()
    }
  }, [gl])

  useEffect(() => {
    const el = gl.domElement

    const isTypingTarget = (target) => {
      const tag = target?.tagName
      return tag === 'INPUT' || tag === 'TEXTAREA' || target?.isContentEditable
    }

    const unlockLook = () => {
      exitPointerLockFallback()
      lockedRef.current = false
      keysRef.current.clear()
      velocity.current.set(0, 0, 0)
    }

    const onClick = () => {
      if (isSpectatorRef.current) return
      if (showEditorRef.current) return
      if (placeTokenModeRef.current) return
      if (walkTokenModeRef.current) return
      if (tokenDraggingRef.current) return
      const ui = useGameStore.getState().ui
      if (ui?.activeInteraction) return
      if (performance.now() < suppressLockUntilRef.current) return
      const storeSuppress = ui?.suppressCameraLockUntil || 0
      if (performance.now() < storeSuppress) return
      if (document.pointerLockElement === el) return
      el.requestPointerLock?.()
    }

    const onPointerLockChange = () => {
      lockedRef.current = document.pointerLockElement === el
      if (!lockedRef.current) {
        keysRef.current.clear()
        velocity.current.set(0, 0, 0)
      }
    }

    const onPointerDown = (event) => {
      // Editor: botão direito arrasta o olhar (sem pointer-lock)
      if (!showEditorRef.current) return
      if (event.button !== 2) return
      if (tokenDraggingRef.current) return
      lookDragRef.current = true
      event.preventDefault()
    }

    const onPointerUp = (event) => {
      if (event.button === 2) lookDragRef.current = false
    }

    const onContextMenu = (event) => {
      if (showEditorRef.current) event.preventDefault()
    }

    const onKeyDown = (event) => {
      if (isTypingTarget(event.target)) return

      // H: esconder/mostrar UI (mestre / produção)
      if (event.code === 'KeyH' && !event.repeat && !event.ctrlKey && !event.metaKey) {
        const role = useGameStore.getState().ui?.viewRole
        if (role === 'master') {
          event.preventDefault()
          toggleUiHidden()
          return
        }
      }

      if (isSpectatorRef.current) return

      if (event.code === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        const activeInteraction = useGameStore.getState().ui?.activeInteraction
        if (activeInteraction) {
          if (activeInteraction.phase === 'closing') {
            useGameStore.getState().clearInteraction()
          } else {
            useGameStore.getState().closeInteraction()
          }
          unlockLook()
          return
        }
        if (showEditorRef.current) {
          if (selectedTokenIdRef.current) {
            selectToken(null)
          }
          return
        }
        // Esc só solta a câmera — nunca cancela caminhada
        unlockLook()
        return
      }

      // X: liga modo andar / cancela modo ou caminhada em andamento
      if (event.code === 'KeyX' && !event.repeat) {
        if (isTypingTarget(event.target)) return
        if (showEditorRef.current) return
        event.preventDefault()
        const walking = useGameStore.getState().ui?.tokenWalk
        if (walking) {
          clearTokenWalk()
          setWalkTokenMode(false)
          return
        }
        if (walkTokenModeRef.current) {
          setWalkTokenMode(false)
          return
        }
        const selectedId = selectedTokenIdRef.current
        if (
          !selectedId ||
          selectedId === 'environment' ||
          String(selectedId).startsWith('player:')
        ) {
          return
        }
        setWalkTokenMode(true)
        return
      }

      // , / . : roleta de sprites do NPC selecionado (teclado EN)
      if (
        (event.code === 'Comma' || event.code === 'Period') &&
        !event.repeat &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        const selectedId = selectedTokenIdRef.current
        if (
          !selectedId ||
          selectedId === 'environment' ||
          String(selectedId).startsWith('player:')
        ) {
          return
        }
        const cycled = useGameStore
          .getState()
          .cycleTokenSprite(selectedId, event.code === 'Comma' ? -1 : 1)
        if (cycled) {
          event.preventDefault()
          return
        }
      }

      // Editor: G/R/T = modo do gizmo (T evita conflito com WASD)
      if (showEditorRef.current && !event.repeat) {
        if (event.code === 'KeyG') {
          event.preventDefault()
          setTransformMode('translate')
          return
        }
        if (event.code === 'KeyR') {
          event.preventDefault()
          setTransformMode('rotate')
          return
        }
        if (event.code === 'KeyT') {
          event.preventDefault()
          setTransformMode('scale')
          return
        }
      }

      // R: zera inclinação (fora do editor)
      if (!showEditorRef.current && event.code === 'KeyR' && !event.repeat) {
        event.preventDefault()
        targetEuler.current.roll = 0
        return
      }

      const key = event.code
      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'KeyQ',
          'KeyE',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Space',
          'ControlLeft',
          'ControlRight'
        ].includes(key)
      ) {
        event.preventDefault()
        keysRef.current.add(key)
      }
    }

    const onKeyUp = (event) => {
      keysRef.current.delete(event.code)
    }

    const onBlur = () => {
      keysRef.current.clear()
    }

    const onWheel = (event) => {
      if (isTypingTarget(event.target)) return
      const locked = lockedRef.current
      const overMap = event.target === el || el.contains(event.target)
      if (!locked && !overMap) return

      event.preventDefault()
      const factor = event.deltaY < 0 ? SPEED_WHEEL_FACTOR : 1 / SPEED_WHEEL_FACTOR
      speedRef.current = clamp(speedRef.current * factor, MIN_SPEED, MAX_SPEED)
      onSpeedChangeRef.current?.(speedRef.current)
    }

    const onPointerMove = (event) => {
      if (tokenDraggingRef.current) return
      // Enquanto arrasta a porta, o mouse controla a abertura — não o olhar
      if (doorDraggingRef.current) return
      const editorLook = showEditorRef.current && lookDragRef.current
      if (!lockedRef.current && !editorLook) return
      targetEuler.current.yaw -= event.movementX * LOOK_SENSITIVITY
      targetEuler.current.pitch = clamp(
        targetEuler.current.pitch - event.movementY * LOOK_SENSITIVITY,
        -PITCH_LIMIT,
        PITCH_LIMIT
      )
    }

    el.addEventListener('click', onClick)
    el.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onPointerUp)
    el.addEventListener('contextmenu', onContextMenu)
    document.addEventListener('pointerlockchange', onPointerLockChange)
    document.addEventListener('pointermove', onPointerMove)
    window.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    window.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      el.removeEventListener('click', onClick)
      el.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      el.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      document.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('wheel', onWheel)
      exitPointerLockFallback()
    }
  }, [gl, selectToken, clearTokenWalk, setWalkTokenMode, setTransformMode, toggleUiHidden])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const keys = keysRef.current
    const target = targetEuler.current
    const look = currentEuler.current
    const locked = lockedRef.current
    const editing = showEditorRef.current

    if (isSpectatorRef.current) {
      look.yaw = THREE.MathUtils.damp(look.yaw, target.yaw, LOOK_DAMP, dt)
      look.pitch = THREE.MathUtils.damp(look.pitch, target.pitch, LOOK_DAMP, dt)
      look.roll = THREE.MathUtils.damp(look.roll, target.roll, LOOK_DAMP, dt)
      syncCameraFromEuler(look.yaw, look.pitch, look.roll)
      return
    }

    // Q / E: inclinação 360° contínua (só com câmera livre)
    if (locked && !editing) {
      if (keys.has('KeyQ') && !keys.has('KeyE')) {
        target.roll += ROLL_SPEED * dt
      } else if (keys.has('KeyE') && !keys.has('KeyQ')) {
        target.roll -= ROLL_SPEED * dt
      }
    }

    look.yaw = THREE.MathUtils.damp(look.yaw, target.yaw, LOOK_DAMP, dt)
    look.pitch = THREE.MathUtils.damp(look.pitch, target.pitch, LOOK_DAMP, dt)
    look.roll = THREE.MathUtils.damp(look.roll, target.roll, LOOK_DAMP, dt)
    syncCameraFromEuler(look.yaw, look.pitch, look.roll)
    reportRotation(look.yaw, look.pitch, look.roll)

    camera.getWorldDirection(forward.current)
    if (forward.current.lengthSq() > 0) forward.current.normalize()

    right.current.crossVectors(forward.current, worldUp.current)
    if (right.current.lengthSq() < 1e-8) {
      right.current.set(1, 0, 0).applyQuaternion(camera.quaternion)
    }
    right.current.y = 0
    if (right.current.lengthSq() > 0) right.current.normalize()

    up.current.copy(worldUp.current)

    desired.current.set(0, 0, 0)
    if (keys.has('KeyW') || keys.has('ArrowUp')) desired.current.add(forward.current)
    if (keys.has('KeyS') || keys.has('ArrowDown')) desired.current.sub(forward.current)
    if (keys.has('KeyD') || keys.has('ArrowRight')) desired.current.add(right.current)
    if (keys.has('KeyA') || keys.has('ArrowLeft')) desired.current.sub(right.current)
    if (keys.has('Space')) desired.current.add(up.current)
    if (keys.has('ControlLeft') || keys.has('ControlRight')) desired.current.sub(up.current)

    if (desired.current.lengthSq() > 0) {
      desired.current.normalize().multiplyScalar(speedRef.current)
    }

    // Sem pointer lock e sem modo editor: não voa a câmera com WASD
    if (!locked && !editing) {
      desired.current.set(0, 0, 0)
    }

    velocity.current.x = THREE.MathUtils.damp(velocity.current.x, desired.current.x, MOVE_DAMP, dt)
    velocity.current.y = THREE.MathUtils.damp(velocity.current.y, desired.current.y, MOVE_DAMP, dt)
    velocity.current.z = THREE.MathUtils.damp(velocity.current.z, desired.current.z, MOVE_DAMP, dt)

    if (velocity.current.lengthSq() > 1e-8) {
      camera.position.addScaledVector(velocity.current, dt)
    }

    camera.getWorldDirection(lookDirScratch.current)
    const pose = {
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      yaw: look.yaw,
      pitch: look.pitch,
      roll: look.roll,
      lookAt: {
        x: camera.position.x + lookDirScratch.current.x * 5,
        y: camera.position.y + lookDirScratch.current.y * 5,
        z: camera.position.z + lookDirScratch.current.z * 5
      }
    }
    cameraPoseRef.current = pose

    if (isDirectorRef.current) {
      const now = performance.now()
      if (now - lastDirectorPublish.current > 80) {
        lastDirectorPublish.current = now
        publishDirectorPose(pose)
      }
    }
  })

  return null
}


export default FirstPersonControls
