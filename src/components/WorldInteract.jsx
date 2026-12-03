import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'

const INTERACT_RANGE = 5.5
/** ~280px de mouse ≈ porta totalmente aberta */
const DOOR_DRAG_SENS = 1 / 280
const NDC = new THREE.Vector2()
const WORLD = new THREE.Vector3()

function isTypingTarget(target) {
  const tag = target?.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable
}

function findInteractableId(hits) {
  for (const hit of hits) {
    let node = hit.object
    while (node) {
      const data = node.userData
      if (data?.interactable && data?.interactId) {
        return data.interactId
      }
      node = node.parent
    }
  }
  return null
}

function doorOpenAmount(obj) {
  if (Number.isFinite(obj?.properties?.openAmount)) {
    return Math.min(1, Math.max(0, Number(obj.properties.openAmount)))
  }
  return obj?.properties?.open ? 1 : 0
}

/**
 * Direção do arraste: mouse pra “puxar” a folha no sentido de abrir.
 * frontDot > 0 = câmera do lado da face frontal da porta.
 */
function doorDragDelta(obj, camera, movementX) {
  const hinge = obj?.properties?.hinge === 'right' ? 'right' : 'left'
  const hingeSign = hinge === 'right' ? 1 : -1
  const yaw = obj?.rotation?.y || 0
  const frontX = Math.sin(yaw)
  const frontZ = Math.cos(yaw)
  const dx = camera.position.x - (obj?.position?.x || 0)
  const dz = camera.position.z - (obj?.position?.z || 0)
  const frontDot = dx * frontX + dz * frontZ
  const side = frontDot >= 0 ? 1 : -1
  return -movementX * hingeSign * side * DOOR_DRAG_SENS
}

/**
 * Mirino foca porta/papel.
 * - Porta: segurar clique + arrastar abre o tanto que quiser; F abre/fecha
 * - Papel: clique (com lock) ou F
 */
export function WorldInteract() {
  const { camera, scene, gl } = useThree()
  const raycaster = useRef(new THREE.Raycaster())
  const setFocusedInteract = useGameStore((state) => state.setFocusedInteract)
  const interactWithObject = useGameStore((state) => state.interactWithObject)
  const setDoorOpenAmount = useGameStore((state) => state.setDoorOpenAmount)
  const setDoorDragging = useGameStore((state) => state.setDoorDragging)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const focusedInteractId = useGameStore((state) => state.ui?.focusedInteractId)
  const focusedRef = useRef(focusedInteractId)
  const showEditorRef = useRef(showEditor)
  const dragRef = useRef(null)

  useEffect(() => {
    focusedRef.current = focusedInteractId
  }, [focusedInteractId])

  useEffect(() => {
    showEditorRef.current = showEditor
    if (showEditor) {
      setFocusedInteract(null)
      if (dragRef.current) {
        dragRef.current = null
        setDoorDragging(false)
      }
    }
  }, [showEditor, setFocusedInteract, setDoorDragging])

  const pickInteractable = (ndcX, ndcY, maxDist = INTERACT_RANGE) => {
    NDC.set(ndcX, ndcY)
    raycaster.current.setFromCamera(NDC, camera)
    raycaster.current.far = maxDist
    const hits = raycaster.current.intersectObjects(scene.children, true)
    return findInteractableId(hits)
  }

  /** Origem da animação: projeção do objeto 3D (ou mirino). */
  const screenOriginForObject = (objectId) => {
    const rect = gl.domElement.getBoundingClientRect()
    const fallback = {
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2
    }
    if (!objectId) return fallback

    const obj = useGameStore.getState().objects?.find((o) => o.id === objectId)
    if (!obj?.position) return fallback

    WORLD.set(
      obj.position.x || 0,
      (obj.position.y || 0) + 0.15,
      obj.position.z || 0
    )
    WORLD.project(camera)
    if (!Number.isFinite(WORLD.x) || !Number.isFinite(WORLD.y)) return fallback
    if (WORLD.z > 1) return fallback

    return {
      clientX: rect.left + (WORLD.x * 0.5 + 0.5) * rect.width,
      clientY: rect.top + (-WORLD.y * 0.5 + 0.5) * rect.height
    }
  }

  const endDoorDrag = () => {
    if (!dragRef.current) return
    dragRef.current = null
    setDoorDragging(false)
    useGameStore.setState((state) => ({
      ui: {
        ...state.ui,
        suppressCameraLockUntil: performance.now() + 200
      }
    }))
  }

  useFrame(() => {
    if (showEditorRef.current) return
    if (useGameStore.getState().ui?.activeInteraction) {
      if (focusedRef.current) setFocusedInteract(null)
      return
    }

    const nextId = pickInteractable(0, 0, INTERACT_RANGE)
    if (nextId !== focusedRef.current) {
      setFocusedInteract(nextId)
    }
  })

  useEffect(() => {
    const el = gl.domElement

    const runInteract = (id) => {
      if (!id) return
      interactWithObject(id, screenOriginForObject(id))
    }

    const beginDoorDrag = (objectId) => {
      const obj = useGameStore.getState().objects?.find((o) => o.id === objectId)
      if (!obj || obj.type !== OBJECT_TYPES.DOOR) return false
      dragRef.current = {
        id: objectId,
        amount: doorOpenAmount(obj)
      }
      setDoorDragging(objectId)
      useGameStore.setState((state) => ({
        ui: {
          ...state.ui,
          suppressCameraLockUntil: performance.now() + 120
        }
      }))
      return true
    }

    const onPointerDown = (event) => {
      if (showEditorRef.current) return
      if (event.button !== 0) return
      if (useGameStore.getState().ui?.activeInteraction) return
      if (document.pointerLockElement !== el) return

      const suppressUntil = useGameStore.getState().ui?.suppressInteractUntil || 0
      if (performance.now() < suppressUntil) return

      const id = pickInteractable(0, 0, INTERACT_RANGE + 1.5)
      if (!id) return

      const obj = useGameStore.getState().objects?.find((o) => o.id === id)
      if (obj?.type === OBJECT_TYPES.DOOR) {
        event.preventDefault()
        event.stopPropagation()
        beginDoorDrag(id)
        return
      }

      event.preventDefault()
      event.stopPropagation()
      runInteract(id)
    }

    const onPointerMove = (event) => {
      const drag = dragRef.current
      if (!drag) return
      const obj = useGameStore.getState().objects?.find((o) => o.id === drag.id)
      if (!obj || obj.type !== OBJECT_TYPES.DOOR) {
        endDoorDrag()
        return
      }
      const delta = doorDragDelta(obj, camera, event.movementX || 0)
      if (Math.abs(delta) < 0.00001) return
      drag.amount = Math.min(1, Math.max(0, drag.amount + delta))
      setDoorOpenAmount(drag.id, drag.amount)
    }

    const onPointerUp = (event) => {
      if (event.button !== 0) return
      endDoorDrag()
    }

    const onKeyDown = (event) => {
      if (isTypingTarget(event.target)) return
      if (showEditorRef.current) return
      if (event.repeat) return
      if (event.code !== 'KeyF') return
      if (useGameStore.getState().ui?.activeInteraction) return

      const suppressUntil = useGameStore.getState().ui?.suppressInteractUntil || 0
      if (performance.now() < suppressUntil) return

      const id = focusedRef.current || useGameStore.getState().ui?.focusedInteractId
      if (!id) return
      event.preventDefault()
      runInteract(id)
    }

    const onPointerLockChange = () => {
      if (document.pointerLockElement !== el) endDoorDrag()
    }

    el.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('pointermove', onPointerMove, true)
    window.addEventListener('pointerup', onPointerUp, true)
    window.addEventListener('pointercancel', onPointerUp, true)
    window.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerlockchange', onPointerLockChange)
    return () => {
      el.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('pointermove', onPointerMove, true)
      window.removeEventListener('pointerup', onPointerUp, true)
      window.removeEventListener('pointercancel', onPointerUp, true)
      window.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      endDoorDrag()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera, scene, interactWithObject, setDoorOpenAmount, setDoorDragging])

  return null
}

export default WorldInteract
