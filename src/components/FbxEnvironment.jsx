import React, {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { useGameStore } from '../stores/gameStore'
import { formatBytes, useFbxBlobSource } from '../hooks/useFbxBlobSource'
import { detectModelFormat } from '../services/assetService'
import {
  hitTransformControlsNear,
  isTransformControlsObject,
  resolveEditorSelection
} from '../utils/editorPick'
import { ModelPrimitive } from './ModelPrimitive'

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

function EnvironmentModel({
  objectUrl,
  format,
  name,
  scale = 0.01,
  position = { x: 0, y: 0, z: 0 },
  rotationY = 0,
  textureMap = null,
  modelRef
}) {
  const groupRef = useRef(null)
  const [rootObject, setRootObject] = useState(null)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const tokenDragging = useGameStore((state) => state.ui?.tokenDragging)
  const selectToken = useGameStore((state) => state.selectToken)
  const selected = selectedTokenId === 'environment'

  const setGroupRef = (node) => {
    groupRef.current = node
    setRootObject(node)
    if (typeof modelRef === 'function') modelRef(node)
    else if (modelRef) modelRef.current = node
  }

  useLayoutEffect(() => {
    const group = groupRef.current
    if (!group) return
    if (showEditor && selected && tokenDragging) return
    group.position.set(position.x || 0, position.y || 0, position.z || 0)
    group.rotation.set(0, rotationY || 0, 0)
    group.scale.setScalar(scale)
  }, [position.x, position.y, position.z, rotationY, scale, showEditor, selected, tokenDragging])

  return (
    <>
      <group
        ref={setGroupRef}
        userData={{ editorPick: 'environment', editorPickId: 'environment' }}
        onPointerDown={(event) => {
          if (!showEditor) return
          event.stopPropagation()
          if (tokenDragging) return
          if (isTransformControlsObject(event.object)) return
          if (hitTransformControlsNear(event.intersections, event.distance)) return

          const nextId = resolveEditorSelection(event.intersections)
          const editingOther =
            Boolean(selectedTokenId) && selectedTokenId !== 'environment'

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
        <ModelPrimitive
          objectUrl={objectUrl}
          format={format}
          name={name}
          hideSky
          textureMap={textureMap}
        />
      </group>
      {showEditor && selected && rootObject && <SelectionBounds target={rootObject} />}
    </>
  )
}

/**
 * Ambiente 3D (FBX/GLB): baixa do servidor e carrega no Three.js.
 */
export const FbxEnvironment = forwardRef(function FbxEnvironment(
  {
    objectUrl,
    assetId = null,
    format = null,
    name = '',
    scale = 0.01,
    position = { x: 0, y: 0, z: 0 },
    rotationY = 0,
    textureMap = null
  },
  ref
) {
  const kind = detectModelFormat(format || name || objectUrl)
  const { source, progress, bytes, fromCache, error } = useFbxBlobSource(objectUrl, {
    assetId
  })

  if (error) {
    return (
      <Html center>
        <div className="map-error">Mapa: {error}</div>
      </Html>
    )
  }

  if (!source) {
    const pct = Math.round((progress || 0) * 100)
    const recv = formatBytes(bytes.received)
    const total = formatBytes(bytes.total)
    const sizeLabel =
      recv && total ? `${recv} / ${total}` : recv ? `${recv}…` : ''
    const label =
      kind === 'glb' || kind === 'gltf' ? 'cidade GLB' : 'cidade FBX'
    return (
      <Html center>
        <div className="map-loading">
          {fromCache ? `Abrindo ${label} do cache…` : `Baixando ${label}…`}
          {!fromCache && sizeLabel ? ` ${sizeLabel}` : ''}
          {!fromCache && pct > 0 ? ` (${pct}%)` : ''}
          {!fromCache && (
            <div style={{ opacity: 0.75, fontSize: 12, marginTop: 6 }}>
              Arquivo grande — na Radmin pode levar alguns minutos. Depois fica em
              cache neste PC.
            </div>
          )}
        </div>
      </Html>
    )
  }

  return (
    <EnvironmentModel
      objectUrl={source}
      format={kind}
      name={name}
      scale={scale}
      position={position}
      rotationY={rotationY}
      textureMap={textureMap}
      modelRef={ref}
    />
  )
})


export default FbxEnvironment
