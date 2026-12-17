import React, { Suspense, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'
import { loadGifTextureEntry, updateGifTexture } from '../services/gifTexture'

const _billboardWorld = new THREE.Vector3()

/**
 * Billboard cilíndrico: só gira no Y para olhar a câmera.
 * Mantém o personagem sempre em pé (nunca de cabeça pra baixo / deitado).
 */
function UprightBillboard({ children, position }) {
  const ref = useRef(null)

  useFrame(({ camera }) => {
    const group = ref.current
    if (!group) return
    group.getWorldPosition(_billboardWorld)
    group.rotation.x = 0
    group.rotation.z = 0
    group.rotation.y = Math.atan2(
      camera.position.x - _billboardWorld.x,
      camera.position.z - _billboardWorld.z
    )
  })

  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  )
}

/** Altura padrão do standee (metros) */
const STANDEE_HEIGHT = 2.2
/** Afunda um pouco no chão pra compensar borda/alpha */
const FOOT_SINK = 0.04
const ALPHA_CUTOFF = 24
const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const HIT_POINT = new THREE.Vector3()
const alphaBoundsCache = new WeakMap()
/** Amortecimento visual do movimento no mapa */
const MOVE_SMOOTH = 14

function getOpaqueBounds(image) {
  if (!image?.width || !image?.height) return null
  if (alphaBoundsCache.has(image)) return alphaBoundsCache.get(image)

  try {
    const w = image.width
    const h = image.height
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) {
      alphaBoundsCache.set(image, null)
      return null
    }
    ctx.drawImage(image, 0, 0)
    const { data } = ctx.getImageData(0, 0, w, h)

    let minX = w
    let minY = h
    let maxX = -1
    let maxY = -1

    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const alpha = data[(y * w + x) * 4 + 3]
        if (alpha > ALPHA_CUTOFF) {
          if (x < minX) minX = x
          if (y < minY) minY = y
          if (x > maxX) maxX = x
          if (y > maxY) maxY = y
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      alphaBoundsCache.set(image, null)
      return null
    }

    const bounds = {
      minX,
      minY,
      maxX,
      maxY,
      width: maxX - minX + 1,
      height: maxY - minY + 1
    }
    alphaBoundsCache.set(image, bounds)
    return bounds
  } catch {
    alphaBoundsCache.set(image, null)
    return null
  }
}

function pointOnFloor(event) {
  if (event.ray?.intersectPlane(FLOOR_PLANE, HIT_POINT)) {
    return { x: HIT_POINT.x, y: 0, z: HIT_POINT.z }
  }
  if (event.point) {
    return { x: event.point.x, y: 0, z: event.point.z }
  }
  return null
}

function useTokenDrag({ id, selectable, draggable, onSelect, onMove, onDragChange }) {
  const dragging = useRef(false)
  const moved = useRef(false)

  const endDrag = (event) => {
    if (!dragging.current) return
    dragging.current = false
    onDragChange?.(false)
    try {
      event?.target?.releasePointerCapture?.(event.pointerId)
    } catch {
      // ignore
    }
  }

  return {
    onPointerDown: (event) => {
      // Modo câmera: não captura o clique (deixa a pointer-lock / câmera funcionar)
      if (!selectable && !draggable) return
      event.stopPropagation()
      if (selectable) {
        const native = event?.nativeEvent || event
        onSelect?.(id, native)
      }
      if (!draggable) return
      dragging.current = true
      moved.current = false
      onDragChange?.(true)
      event.target.setPointerCapture?.(event.pointerId)
    },
    // Impede o click de cair no plano do chão (que chama selectToken(null))
    onClick: (event) => {
      if (!selectable && !draggable) return
      event.stopPropagation()
    },
    onPointerUp: (event) => {
      if (!selectable && !draggable && !dragging.current) return
      event.stopPropagation()
      endDrag(event)
    },
    onPointerCancel: (event) => {
      if (!selectable && !draggable && !dragging.current) return
      event.stopPropagation()
      endDrag(event)
    },
    onPointerMove: (event) => {
      if (!dragging.current || !draggable) return
      event.stopPropagation()
      const next = pointOnFloor(event)
      if (next) {
        moved.current = true
        onMove?.(id, next)
      }
    }
  }
}

function GroundMarker({ selected, radius = 0.35, color = '#4db8d9' }) {
  return (
    <group position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <circleGeometry args={[radius, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      {selected && (
        <mesh position={[0, 0, 0.01]}>
          <circleGeometry args={[radius * 0.55, 28]} />
          <meshBasicMaterial color={color} transparent opacity={0.92} depthWrite={false} />
        </mesh>
      )}
      {selected && (
        <mesh position={[0, 0, 0.015]}>
          <ringGeometry args={[radius + 0.02, radius + 0.12, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      )}
    </group>
  )
}

function applyStandeeTextureLayout(texture) {
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  texture.premultiplyAlpha = false
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping

  const img = texture.image
  const bounds = getOpaqueBounds(img)
  const fullW = img?.width || 1
  const fullH = img?.height || 1

  if (bounds) {
    texture.offset.set(bounds.minX / fullW, 1 - bounds.maxY / fullH)
    texture.repeat.set(bounds.width / fullW, bounds.height / fullH)
    texture.needsUpdate = true
    const aspect = bounds.width / bounds.height
    const height = STANDEE_HEIGHT
    return { width: height * aspect, height }
  }

  texture.offset.set(0, 0)
  texture.repeat.set(1, 1)
  const aspect = fullW / fullH
  const height = STANDEE_HEIGHT
  return {
    width: height * (Number.isFinite(aspect) ? aspect : 0.55),
    height
  }
}

function StandeePlane({ texture, selected, markerColor, handlers }) {
  const layout = useMemo(() => applyStandeeTextureLayout(texture), [texture])
  const centerY = layout.height / 2 - FOOT_SINK

  return (
    <group>
      <UprightBillboard position={[0, centerY, 0]}>
        <mesh {...handlers}>
          <planeGeometry args={[layout.width, layout.height]} />
          <meshStandardMaterial
            map={texture}
            transparent
            alphaTest={0.12}
            depthWrite
            side={THREE.DoubleSide}
            roughness={0.85}
            metalness={0.05}
            envMapIntensity={0.35}
          />
        </mesh>
      </UprightBillboard>
      <GroundMarker
        selected={selected}
        radius={Math.max(0.28, layout.width * 0.28)}
        color={markerColor}
      />
    </group>
  )
}

function StaticTokenImageStandee({ imageUrl, selected, markerColor, handlers }) {
  const texture = useTexture(imageUrl)
  return (
    <StandeePlane
      texture={texture}
      selected={selected}
      markerColor={markerColor}
      handlers={handlers}
    />
  )
}

/**
 * Carrega a URL, detecta GIF pelos bytes e anima frame a frame.
 * Funciona com blob: URLs (sem .gif no nome).
 */
function SmartImageStandee({ imageUrl, selected, markerColor, handlers }) {
  const entry = loadGifTextureEntry(imageUrl)

  useFrame((_, delta) => {
    if (entry.status === 'success') updateGifTexture(entry, delta)
  })

  if (entry.status === 'pending') throw entry.promise
  if (entry.status === 'error') throw entry.error

  if (entry.status === 'success' && entry.texture) {
    return (
      <StandeePlane
        texture={entry.texture}
        selected={selected}
        markerColor={markerColor}
        handlers={handlers}
      />
    )
  }

  // PNG/JPG/WEBP etc.
  return (
    <StaticTokenImageStandee
      imageUrl={imageUrl}
      selected={selected}
      markerColor={markerColor}
      handlers={handlers}
    />
  )
}

/**
 * Standee: plano com a imagem + transparência, pés no chão (corta padding do PNG).
 * GIFs são decodificados frame a frame (TextureLoader congela no 1º frame).
 */
function TokenImageStandee({ imageUrl, selected, markerColor, handlers }) {
  return (
    <SmartImageStandee
      imageUrl={imageUrl}
      selected={selected}
      markerColor={markerColor}
      handlers={handlers}
    />
  )
}

/** Fallback sem imagem: silhueta retangular, não bola */
function TokenFallbackStandee({ color, selected, markerColor, handlers }) {
  const height = STANDEE_HEIGHT
  const width = height * 0.45
  const centerY = height / 2 - FOOT_SINK

  return (
    <group>
      <UprightBillboard position={[0, centerY, 0]}>
        <mesh {...handlers}>
          <planeGeometry args={[width, height]} />
          <meshStandardMaterial
            color={color || '#ff6b6b'}
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
            roughness={0.85}
            metalness={0.05}
          />
        </mesh>
      </UprightBillboard>
      <GroundMarker selected={selected} radius={0.3} color={markerColor} />
    </group>
  )
}

/**
 * NPC como imagem em pé (standee), não token circular.
 */
function tokenUniformScale(scale) {
  const value = Number(scale?.x ?? scale?.y ?? scale?.z ?? 1)
  return Number.isFinite(value) && value > 0 ? value : 1
}

function TokenMesh({
  id,
  color,
  markerColor,
  imageUrl,
  position,
  scale,
  selected,
  onSelect,
  onMove,
  onDragChange,
  onGroupRef,
  selectable = false,
  draggable,
  freezeTransform
}) {
  const groupRef = useRef(null)
  const displayPos = useRef({
    x: position?.x ?? 0,
    y: position?.y ?? 0,
    z: position?.z ?? 0
  })
  const handlers = useTokenDrag({
    id,
    selectable,
    draggable,
    onSelect,
    onMove,
    onDragChange
  })
  const uniform = tokenUniformScale(scale)

  const setGroupRef = (node) => {
    groupRef.current = node
    if (selected) onGroupRef?.(node)
  }

  React.useEffect(() => {
    if (selected) onGroupRef?.(groupRef.current)
    return () => {
      if (selected) onGroupRef?.(null)
    }
  }, [selected, onGroupRef])

  useFrame((_, delta) => {
    const group = groupRef.current
    if (!group) return
    // Enquanto o gizmo arrasta, acompanha a posição live (evita snap-back)
    if (freezeTransform) {
      displayPos.current.x = group.position.x
      displayPos.current.y = group.position.y
      displayPos.current.z = group.position.z
      return
    }
    const dt = Math.min(delta, 0.05)
    const targetX = position?.x ?? 0
    const targetY = position?.y ?? 0
    const targetZ = position?.z ?? 0
    displayPos.current.x = THREE.MathUtils.damp(displayPos.current.x, targetX, MOVE_SMOOTH, dt)
    displayPos.current.y = THREE.MathUtils.damp(displayPos.current.y, targetY, MOVE_SMOOTH, dt)
    displayPos.current.z = THREE.MathUtils.damp(displayPos.current.z, targetZ, MOVE_SMOOTH, dt)
    group.position.set(displayPos.current.x, displayPos.current.y, displayPos.current.z)
    group.scale.setScalar(uniform)
  })

  return (
    <group
      ref={setGroupRef}
      userData={{ editorPick: 'token', editorPickId: id }}
      position={[position?.x ?? 0, position?.y ?? 0, position?.z ?? 0]}
      scale={[uniform, uniform, uniform]}
    >
      {imageUrl ? (
        <Suspense
          fallback={
            <TokenFallbackStandee
              color={color}
              selected={selected}
              markerColor={markerColor}
              handlers={handlers}
            />
          }
        >
          <TokenImageStandee
            imageUrl={imageUrl}
            selected={selected}
            markerColor={markerColor}
            handlers={handlers}
          />
        </Suspense>
      ) : (
        <TokenFallbackStandee
          color={color}
          selected={selected}
          markerColor={markerColor}
          handlers={handlers}
        />
      )}
    </group>
  )
}

/**
 * Raycast no plano Y=0 infinito — mapas FBX escalados passam facilmente de 200×200.
 * @this {THREE.Mesh}
 */
function infiniteFloorRaycast(raycaster, intersects) {
  if (!raycaster?.ray?.intersectPlane(FLOOR_PLANE, HIT_POINT)) return
  const distance = raycaster.ray.origin.distanceTo(HIT_POINT)
  if (!Number.isFinite(distance) || distance < 1e-6) return
  intersects.push({
    distance,
    point: HIT_POINT.clone(),
    object: this,
    face: null,
    faceIndex: undefined,
    uv: undefined
  })
}

/**
 * Plano invisível para capturar cliques de posicionamento no chão.
 * Tamanho da geometria é irrelevante: o raycast é infinito em Y=0.
 */
export function TokenPlacementPlane({ enabled, onPlace, onEmptyClick }) {
  return (
    <mesh
      ref={(node) => {
        if (node) node.raycast = infiniteFloorRaycast
      }}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0, 0]}
      onClick={(event) => {
        event.stopPropagation()
        if (enabled) {
          const next = pointOnFloor(event)
          if (next) onPlace?.(next)
          return
        }
        onEmptyClick?.()
      }}
      onPointerDown={(event) => {
        // Evita que o clique no chão peça pointer-lock da câmera
        if (enabled) event.stopPropagation()
      }}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        transparent
        opacity={0}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

const WALK_SPEED = 4.5

/** Move o token suavemente até ui.tokenWalk */
function TokenWalkDriver() {
  const tokenWalk = useGameStore((state) => state.ui?.tokenWalk)
  const moveToken = useGameStore((state) => state.moveToken)
  const clearTokenWalk = useGameStore((state) => state.clearTokenWalk)

  useFrame((_, delta) => {
    if (!tokenWalk?.tokenId) return
    const obj = (useGameStore.getState().objects || []).find(
      (o) => o.id === tokenWalk.tokenId
    )
    if (!obj) {
      clearTokenWalk()
      return
    }

    const pos = obj.position || { x: 0, y: 0, z: 0 }
    const dx = tokenWalk.x - (pos.x || 0)
    const dz = tokenWalk.z - (pos.z || 0)
    const dist = Math.hypot(dx, dz)
    const step = WALK_SPEED * Math.min(delta, 0.05)

    if (dist <= step || dist < 0.04) {
      moveToken(tokenWalk.tokenId, { x: tokenWalk.x, y: 0, z: tokenWalk.z })
      clearTokenWalk()
      return
    }

    const t = step / dist
    moveToken(tokenWalk.tokenId, {
      x: (pos.x || 0) + dx * t,
      y: 0,
      z: (pos.z || 0) + dz * t
    })
  })

  return null
}

function WalkTargetMarker({ x, z, color = '#4db8d9' }) {
  return (
    <group position={[x, 0.04, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <ringGeometry args={[0.28, 0.42, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.95} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, -0.01]}>
        <circleGeometry args={[0.12, 20]} />
        <meshBasicMaterial color={color} transparent opacity={0.75} depthWrite={false} />
      </mesh>
    </group>
  )
}

/**
 * Renderiza NPCs como standees de imagem no mapa.
 * @param {{ allowDrag?: boolean, targetRef?: React.MutableRefObject<import('three').Object3D|null> }} props
 */
export function MapTokens({ allowDrag = true, targetRef = null }) {
  const objects = useGameStore((state) => state.objects)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const selectedTokenIds = useGameStore((state) => state.ui?.selectedTokenIds) || []
  const placeTokenMode = useGameStore((state) => state.ui?.placeTokenMode)
  const walkTokenMode = useGameStore((state) => state.ui?.walkTokenMode)
  const tokenWalk = useGameStore((state) => state.ui?.tokenWalk)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const tokenDragging = useGameStore((state) => state.ui?.tokenDragging)
  const layers = useGameStore((state) => state.ui?.layers)
  const markerColor = useGameStore(
    (state) => state.currentPlayer?.color || state.players?.[state.currentPlayer?.id]?.color || '#4db8d9'
  )
  const selectToken = useGameStore((state) => state.selectToken)
  const moveToken = useGameStore((state) => state.moveToken)
  const setPlaceTokenMode = useGameStore((state) => state.setPlaceTokenMode)
  const startTokenWalk = useGameStore((state) => state.startTokenWalk)
  const setTokenDragging = useGameStore((state) => state.setTokenDragging)

  const tokensVisible = layers?.tokens !== false
  const npcs = useMemo(
    () =>
      (objects || []).filter(
        (obj) => obj.type === OBJECT_TYPES.TOKEN && obj.visible !== false
      ),
    [objects]
  )

  const canPlace =
    !showEditor &&
    placeTokenMode &&
    Boolean(selectedTokenId) &&
    selectedTokenId !== 'environment' &&
    !String(selectedTokenId).startsWith('player:')

  const selectedIsMovableToken =
    Boolean(selectedTokenId) &&
    selectedTokenId !== 'environment' &&
    !String(selectedTokenId).startsWith('player:')

  // Andar só com modo ativo (atalho X); clique normal no chão deseleciona
  const canWalk =
    !showEditor &&
    walkTokenMode &&
    selectedIsMovableToken

  // Fora do editor: clique no token seleciona; chão deseleciona (ou coloca/anda)
  const floorClickEnabled =
    canPlace || canWalk || (!showEditor && selectedIsMovableToken)
  const selectEnabled = true
  // Drag livre só fora do editor; no editor usa o gizmo
  const dragEnabled = allowDrag && !showEditor && !walkTokenMode

  const handleFloorClick = (position) => {
    if (!selectedIsMovableToken) return
    if (canPlace) {
      moveToken(selectedTokenId, position)
      setPlaceTokenMode(false)
      return
    }
    if (canWalk) {
      startTokenWalk(selectedTokenId, position)
      return
    }
    // Clique no chão sem modo andar → deseleciona
    selectToken(null)
  }

  const handleSelect = (id, event) => {
    // Ctrl/Cmd no mapa: multi-seleção; clique normal: só este
    if (event?.ctrlKey || event?.metaKey) {
      selectToken(id, { mode: 'toggle' })
      return
    }
    selectToken(id)
  }

  const handleGroupRef = React.useCallback(
    (node) => {
      if (!targetRef) return
      targetRef.current = node
    },
    [targetRef]
  )

  if (!tokensVisible) return null

  return (
    <>
      <TokenWalkDriver />
      {tokenWalk && (
        <WalkTargetMarker x={tokenWalk.x} z={tokenWalk.z} color={markerColor} />
      )}

      <TokenPlacementPlane
        enabled={floorClickEnabled}
        onPlace={handleFloorClick}
        onEmptyClick={() => {
          if (walkTokenMode || placeTokenMode) return
          selectToken(null)
        }}
      />

      {npcs.map((npc) => {
        const selected = selectedTokenId === npc.id
        return (
          <TokenMesh
            key={`${npc.id}:${npc.properties?.imageUrl || 'no-img'}`}
            id={npc.id}
            color={npc.properties?.color}
            markerColor={markerColor}
            imageUrl={npc.properties?.imageUrl || null}
            position={npc.position}
            scale={npc.scale}
            selected={selected}
            onSelect={handleSelect}
            onMove={moveToken}
            onDragChange={setTokenDragging}
            onGroupRef={selected ? handleGroupRef : undefined}
            selectable={selectEnabled}
            draggable={dragEnabled}
            freezeTransform={Boolean(showEditor && selected && tokenDragging)}
          />
        )
      })}
    </>
  )
}

export default MapTokens
