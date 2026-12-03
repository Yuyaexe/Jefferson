import React, { useEffect, useRef } from 'react'
import { TransformControls } from '@react-three/drei'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'

/**
 * Gizmo 3D (mover / rotacionar / escalar) para o alvo selecionado no modo editor.
 * @param {{ object: import('three').Object3D | null }} props
 */
export function SceneTransformGizmo({ object }) {
  const controlsRef = useRef(null)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const transformMode = useGameStore((state) => state.ui?.transformMode) || 'translate'
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const objects = useGameStore((state) => state.objects)
  const setTokenDragging = useGameStore((state) => state.setTokenDragging)
  const setRoomEnvironment = useGameStore((state) => state.setRoomEnvironment)
  const moveToken = useGameStore((state) => state.moveToken)
  const setTokenScale = useGameStore((state) => state.setTokenScale)
  const updateObject = useGameStore((state) => state.updateObject)

  const selectedObj = (objects || []).find((o) => o.id === selectedTokenId)
  const isProp = selectedObj?.type === OBJECT_TYPES.PROP
  const isDoor = selectedObj?.type === OBJECT_TYPES.DOOR
  const isToken = selectedObj?.type === OBJECT_TYPES.TOKEN
  // Props “no chão”: ao arrastar X/Z mantém a altura; eixo Y continua livre p/ ajustar rodas
  const propGrounded = isProp && selectedObj?.properties?.grounded !== false
  const holdGroundY =
    ((propGrounded && isProp) || isDoor) && transformMode === 'translate'
  const storedPropY = Number(selectedObj?.position?.y) || 0
  const heldYRef = useRef(storedPropY)
  heldYRef.current = storedPropY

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

    if (isProp || isDoor) {
      const uniform = isDoor
        ? 1
        : Math.min(50, Math.max(0.001, object.scale.x || 0.01))
      if (isDoor) object.scale.set(1, 1, 1)
      else object.scale.setScalar(uniform)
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
        scale: { x: uniform, y: uniform, z: uniform }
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

  // Token/porta: Y sempre 0. Prop no chão: só preserva Y ao mover X/Z; seta Y livre.
  useEffect(() => {
    const controls = controlsRef.current
    if (!controls || !object) return undefined
    if (!holdGroundY && !isToken && !isDoor) return undefined

    const onObjectChange = () => {
      if (isToken || isDoor) {
        object.position.y = 0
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
  }, [object, holdGroundY, isToken, isDoor])

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return undefined

    const onDragChanged = (event) => {
      const dragging = Boolean(event?.value)
      setTokenDragging(dragging)
      if (!dragging) syncToStore()
    }

    controls.addEventListener('dragging-changed', onDragChanged)
    return () => {
      controls.removeEventListener('dragging-changed', onDragChanged)
      setTokenDragging(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [object, selectedTokenId, setTokenDragging, isProp, isToken])

  if (!showEditor || !object || !selectedTokenId) return null
  if (String(selectedTokenId).startsWith('player:')) return null

  return (
    <TransformControls
      key={String(selectedTokenId)}
      ref={controlsRef}
      object={object}
      mode={transformMode}
      space="world"
      size={0.85}
      showX
      showY={transformMode === 'translate' ? !isToken : true}
      showZ
      onMouseDown={(event) => {
        event?.stopPropagation?.()
        setTokenDragging(true)
      }}
      onMouseUp={(event) => {
        event?.stopPropagation?.()
        setTokenDragging(false)
        syncToStore()
      }}
    />
  )
}

export default SceneTransformGizmo
