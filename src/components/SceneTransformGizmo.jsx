import React, { useEffect, useRef } from 'react'
import { TransformControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'
import { cameraPoseRef } from '../utils/cameraPoseRef'

/**
 * Gizmo 3D (mover / rotacionar / escalar) para o alvo selecionado no modo editor.
 * Props no chão: só eixos X/Z no modo mover + setas do teclado.
 * @param {{ object: import('three').Object3D | null }} props
 */
export function SceneTransformGizmo({ object }) {
  const controlsRef = useRef(null)
  const beforeRef = useRef(null)
  const { camera } = useThree()
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const transformMode = useGameStore((state) => state.ui?.transformMode) || 'translate'
  const transformSnap = useGameStore((state) => state.ui?.transformSnap)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const objects = useGameStore((state) => state.objects)
  const setTokenDragging = useGameStore((state) => state.setTokenDragging)
  const setRoomEnvironment = useGameStore((state) => state.setRoomEnvironment)
  const moveToken = useGameStore((state) => state.moveToken)
  const setTokenScale = useGameStore((state) => state.setTokenScale)
  const updateObject = useGameStore((state) => state.updateObject)
  const pushUndo = useGameStore((state) => state.pushUndo)

  const selectedObj = (objects || []).find((o) => o.id === selectedTokenId)
  const isProp = selectedObj?.type === OBJECT_TYPES.PROP
  const isDoor = selectedObj?.type === OBJECT_TYPES.DOOR
  const isToken = selectedObj?.type === OBJECT_TYPES.TOKEN
  const isSmoke = selectedObj?.type === OBJECT_TYPES.FX_SMOKE
  const propGrounded = isProp && selectedObj?.properties?.grounded !== false
  const holdGroundY =
    ((propGrounded && isProp) || isDoor) && transformMode === 'translate'
  const hideYAxis =
    transformMode === 'translate' && (isToken || isDoor || propGrounded || isSmoke)
  const storedPropY = Number(selectedObj?.position?.y) || 0
  const heldYRef = useRef(storedPropY)
  heldYRef.current = storedPropY

  const captureBefore = () => {
    if (!selectedTokenId) return
    if (selectedTokenId === 'environment') {
      const env = useGameStore.getState().currentRoom?.map?.environment
      beforeRef.current = {
        type: 'env-transform',
        before: {
          position: { ...(env?.position || { x: 0, y: 0, z: 0 }) },
          rotationY: env?.rotationY || 0,
          scale: env?.scale ?? 0.01
        }
      }
      return
    }
    if (!selectedObj) return
    beforeRef.current = {
      type: 'object-transform',
      objectId: selectedTokenId,
      before: {
        position: { ...(selectedObj.position || { x: 0, y: 0, z: 0 }) },
        rotation: { ...(selectedObj.rotation || { x: 0, y: 0, z: 0 }) },
        scale: { ...(selectedObj.scale || { x: 1, y: 1, z: 1 }) }
      }
    }
  }

  const commitUndo = () => {
    if (beforeRef.current) {
      pushUndo(beforeRef.current)
      beforeRef.current = null
    }
  }

  const syncToStore = () => {
    if (!object || !selectedTokenId) return

    if (selectedTokenId === 'environment') {
      const sx = object.scale.x
      const uniform = Number.isFinite(sx) ? Math.max(0.001, sx) : 0.01
      object.scale.setScalar(uniform)
      setRoomEnvironment({
        position: {
          x: object.position.x,
          y: object.position.y,
          z: object.position.z
        },
        rotationY: object.rotation.y,
        scale: uniform
      })
      return
    }

    if (String(selectedTokenId).startsWith('player:')) return

    if (isProp || isDoor || isSmoke) {
      const uniform = isDoor
        ? 1
        : Math.min(50, Math.max(0.001, object.scale.x || 0.01))
      if (isDoor) object.scale.set(1, 1, 1)
      else if (!isSmoke) object.scale.setScalar(uniform)
      heldYRef.current = object.position.y
      updateObject(selectedTokenId, {
        position: {
          x: object.position.x,
          y: isDoor ? 0 : object.position.y,
          z: object.position.z
        },
        rotation: {
          x: object.rotation.x,
          y: object.rotation.y,
          z: object.rotation.z
        },
        scale: isSmoke
          ? { x: 1, y: 1, z: 1 }
          : { x: uniform, y: uniform, z: uniform }
      })
      return
    }

    if (!isToken) return

    const uniform = Math.min(5, Math.max(0.2, object.scale.x || 1))
    object.scale.setScalar(uniform)
    object.position.y = 0
    moveToken(selectedTokenId, {
      x: object.position.x,
      y: 0,
      z: object.position.z
    })
    setTokenScale(selectedTokenId, uniform)
    updateObject(selectedTokenId, {
      rotation: {
        x: object.rotation.x,
        y: object.rotation.y,
        z: object.rotation.z
      }
    })
  }

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls || !object) return undefined
    if (!holdGroundY && !isToken && !isDoor) return undefined

    const onObjectChange = () => {
      if (isToken || isDoor) {
        object.position.y = 0
        return
      }
      if (hideYAxis) {
        object.position.y = heldYRef.current
        return
      }
      const axis = String(controls.axis || '')
      const movingY = axis.includes('Y')
      if (movingY) {
        heldYRef.current = object.position.y
        return
      }
      object.position.y = heldYRef.current
    }
    controls.addEventListener('objectChange', onObjectChange)
    return () => controls.removeEventListener('objectChange', onObjectChange)
  }, [object, holdGroundY, isToken, isDoor, hideYAxis])

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return undefined

    const onDragChanged = (event) => {
      const dragging = Boolean(event?.value)
      setTokenDragging(dragging)
      if (dragging) captureBefore()
      else {
        syncToStore()
        commitUndo()
      }
    }

    controls.addEventListener('dragging-changed', onDragChanged)
    return () => {
      controls.removeEventListener('dragging-changed', onDragChanged)
      setTokenDragging(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [object, selectedTokenId, setTokenDragging, isProp, isToken, isSmoke])

  // Setas: move selecionado no plano do chão (relativo à câmera)
  useEffect(() => {
    if (!showEditor || !selectedTokenId || selectedTokenId === 'environment') {
      return undefined
    }
    if (String(selectedTokenId).startsWith('player:')) return undefined

    const onKeyDown = (event) => {
      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || event.target?.isContentEditable) {
        return
      }
      const codes = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
      if (!codes.includes(event.code)) return

      const state = useGameStore.getState()
      if (state.ui?.transformMode && state.ui.transformMode !== 'translate') {
        /* setas ainda movem posição no chão — mais útil que nada */
      }
      const obj = (state.objects || []).find((o) => o.id === selectedTokenId)
      if (!obj) return
      if (
        obj.type !== OBJECT_TYPES.PROP &&
        obj.type !== OBJECT_TYPES.DOOR &&
        obj.type !== OBJECT_TYPES.TOKEN &&
        obj.type !== OBJECT_TYPES.FX_SMOKE
      ) {
        return
      }

      event.preventDefault()
      const step = event.shiftKey ? 0.15 : 0.6

      const forward = new THREE.Vector3()
      camera.getWorldDirection(forward)
      forward.y = 0
      if (forward.lengthSq() < 1e-6) {
        const pose = cameraPoseRef.current
        if (pose?.lookAt) {
          forward.set(pose.lookAt.x - pose.x, 0, pose.lookAt.z - pose.z)
        } else {
          forward.set(0, 0, -1)
        }
      }
      forward.normalize()
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize()

      let dx = 0
      let dz = 0
      if (event.code === 'ArrowUp') {
        dx += forward.x * step
        dz += forward.z * step
      } else if (event.code === 'ArrowDown') {
        dx -= forward.x * step
        dz -= forward.z * step
      } else if (event.code === 'ArrowRight') {
        dx += right.x * step
        dz += right.z * step
      } else if (event.code === 'ArrowLeft') {
        dx -= right.x * step
        dz -= right.z * step
      }

      const nextPos = {
        x: (Number(obj.position?.x) || 0) + dx,
        y:
          obj.type === OBJECT_TYPES.DOOR || obj.type === OBJECT_TYPES.TOKEN
            ? 0
            : Number(obj.position?.y) || 0,
        z: (Number(obj.position?.z) || 0) + dz
      }

      if (!event.repeat) {
        state.pushUndo({
          type: 'object-transform',
          objectId: selectedTokenId,
          before: { position: { ...(obj.position || { x: 0, y: 0, z: 0 }) } }
        })
      }

      if (obj.type === OBJECT_TYPES.TOKEN) {
        state.moveToken(selectedTokenId, nextPos)
      } else {
        state.updateObject(selectedTokenId, { position: nextPos })
      }

      if (object) {
        object.position.set(nextPos.x, nextPos.y, nextPos.z)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showEditor, selectedTokenId, camera, object])

  if (!showEditor || !object || !selectedTokenId) return null
  if (String(selectedTokenId).startsWith('player:')) return null

  const snapOn = Boolean(transformSnap)
  const gizmoSize = isProp || isSmoke ? 1.35 : 0.95

  return (
    <TransformControls
      key={String(selectedTokenId)}
      ref={controlsRef}
      object={object}
      mode={transformMode}
      space="world"
      size={gizmoSize}
      showX
      showY={!hideYAxis}
      showZ
      translationSnap={snapOn ? 0.25 : null}
      rotationSnap={snapOn ? Math.PI / 12 : null}
      scaleSnap={snapOn ? 0.05 : null}
      onMouseDown={(event) => {
        event?.stopPropagation?.()
      }}
      onMouseUp={(event) => {
        event?.stopPropagation?.()
      }}
    />
  )
}

export default SceneTransformGizmo
