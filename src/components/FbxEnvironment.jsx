import React, { forwardRef, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFBX } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '../stores/gameStore'
import {
  hitTransformControlsNear,
  isTransformControlsObject,
  resolveEditorSelection
} from '../utils/editorPick'
import { isEmbeddedSkyMesh, prepareFbxScene } from '../utils/fbxSceneUtils'

/** BoxHelper na raiz da cena (não pode ser filho do group escalado). */
function SelectionBounds({ target }) {
  const helper = useMemo(() => {
    const box = new THREE.BoxHelper(target, '#4db8d9')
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
 * Ambiente FBX carregado via ObjectURL / path.
 * Transform fica no group wrapper para o gizmo do editor.
 */
export const FbxEnvironment = forwardRef(function FbxEnvironment(
  { objectUrl, scale = 0.01, position = { x: 0, y: 0, z: 0 }, rotationY = 0 },
  ref
) {
  const groupRef = useRef(null)
  const [rootObject, setRootObject] = useState(null)
  const fbx = useFBX(objectUrl)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const tokenDragging = useGameStore((state) => state.ui?.tokenDragging)
  const selectToken = useGameStore((state) => state.selectToken)
  const selected = selectedTokenId === 'environment'

  const setGroupRef = (node) => {
    groupRef.current = node
    setRootObject(node)
    if (typeof ref === 'function') ref(node)
    else if (ref) ref.current = node
  }

  const scene = useMemo(() => {
    const cloned = fbx.clone(true)
    prepareFbxScene(cloned, { hideSky: true, forceLit: true, doubleSide: true })
    return cloned
  }, [fbx])

  useLayoutEffect(() => {
    const group = groupRef.current
    if (!group) return
    if (showEditor && selected && tokenDragging) return
    group.position.set(position.x || 0, position.y || 0, position.z || 0)
    group.rotation.set(0, rotationY || 0, 0)
    group.scale.setScalar(scale)
  }, [position.x, position.y, position.z, rotationY, scale, showEditor, selected, tokenDragging])

  useEffect(() => {
    scene.traverse((child) => {
      if (child.isMesh && isEmbeddedSkyMesh(child, scene)) {
        child.visible = false
        child.castShadow = false
        child.receiveShadow = false
      }
    })
  }, [scene])

  useEffect(() => {
    return () => {
      scene.traverse((child) => {
        if (child.isMesh) {
          child.geometry?.dispose?.()
          const mats = Array.isArray(child.material) ? child.material : [child.material]
          mats.forEach((m) => m?.dispose?.())
        }
      })
    }
  }, [scene])

  return (
    <>
      <group
        ref={setGroupRef}
        userData={{ editorPick: 'environment', editorPickId: 'environment' }}
        onPointerDown={(event) => {
          if (!showEditor) return
          event.stopPropagation()
          // Gizmo / arraste: não roubar a seleção do prop/token (ex.: carro)
          if (tokenDragging) return
          if (isTransformControlsObject(event.object)) return
          if (hitTransformControlsNear(event.intersections, event.distance)) return

          const nextId = resolveEditorSelection(event.intersections)
          const editingOther =
            Boolean(selectedTokenId) && selectedTokenId !== 'environment'

          // Com um modelo já selecionado, só troca se o clique acertou outro prop/token.
          // Evita o mapa “roubar” o gizmo ao clicar perto do carro.
          if (editingOther) {
            if (nextId && nextId !== 'environment') selectToken(nextId)
            return
          }

          selectToken(nextId || 'environment')
        }}
        onClick={(event) => {
          if (!showEditor) return
          event.stopPropagation()
        }}
      >
        <primitive object={scene} />
      </group>
      {showEditor && selected && rootObject && <SelectionBounds target={rootObject} />}
    </>
  )
})

export default FbxEnvironment
