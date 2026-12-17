import React, { Suspense, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { useGameStore } from '../stores/gameStore'
import { FbxEnvironment } from './FbxEnvironment'
import { FirstPersonControls } from './FirstPersonControls'
import { SceneAtmosphere } from './SceneAtmosphere'
import { ScenePostFX } from './ScenePostFX'
import { SceneTools } from './SceneTools'
import { MapTokens } from './MapTokens'
import { MapProps } from './MapProps'
import { MapDoors } from './MapDoors'
import { MapSmokeFx } from './MapSmokeFx'
import { MapLightMarkers } from './MapLightMarkers'
import { WorldInteract } from './WorldInteract'
import { SceneTransformGizmo } from './SceneTransformGizmo'
import { InteractionOverlay } from './InteractionOverlay'
import { PaperFly3D } from './PaperFly3D'
import { MapWaypoints } from './MapWaypoints'
import { EditorToolbar } from './EditorToolbar'
import { OBJECT_TYPES } from '../config/game'

const FP_SPAWN = [0, 1.6, 5]

function DefaultFloor({ color = '#3a3a4a' }) {
  return (
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[4000, 4000]} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

function MapLoadingFallback() {
  return (
    <Html center>
      <div className="map-loading">Carregando mapa 3D…</div>
    </Html>
  )
}

function MapErrorFallback({ message }) {
  return (
    <Html center>
      <div className="map-error">{message || 'Falha ao carregar o FBX.'}</div>
    </Html>
  )
}

class EnvironmentErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return <MapErrorFallback message={this.state.error.message} />
    }
    return this.props.children
  }
}

/**
 * Resolve o Object3D alvo do gizmo a partir das refs de env/token/prop/door.
 */
function EditorGizmoBridge({ envRef, tokenRef, propRef, doorRef, smokeRef }) {
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const objects = useGameStore((state) => state.objects)
  const [target, setTarget] = useState(null)
  const targetRef = useRef(null)

  useFrame(() => {
    if (!showEditor || !selectedTokenId) {
      if (targetRef.current) {
        targetRef.current = null
        setTarget(null)
      }
      return
    }
    let next = null
    if (selectedTokenId === 'environment') {
      next = envRef.current
    } else {
      const obj = (objects || []).find((o) => o.id === selectedTokenId)
      if (obj?.type === OBJECT_TYPES.PROP) next = propRef.current
      else if (obj?.type === OBJECT_TYPES.DOOR) next = doorRef.current
      else if (obj?.type === OBJECT_TYPES.TOKEN) next = tokenRef.current
      else if (obj?.type === OBJECT_TYPES.FX_SMOKE) next = smokeRef.current
    }
    if (next !== targetRef.current) {
      targetRef.current = next || null
      setTarget(next || null)
    }
  })

  return <SceneTransformGizmo object={target} />
}

/**
 * Mapa 3D: ambiente FBX opcional + câmera em 1ª pessoa.
 */
export function Map3D() {
  const currentRoom = useGameStore((state) => state.currentRoom)
  const currentPlayer = useGameStore((state) => state.currentPlayer)
  const setRoomAtmosphere = useGameStore((state) => state.setRoomAtmosphere)
  const layers = useGameStore((state) => state.ui?.layers)
  const placeTokenMode = useGameStore((state) => state.ui?.placeTokenMode)
  const walkTokenMode = useGameStore((state) => state.ui?.walkTokenMode)
  const tokenWalk = useGameStore((state) => state.ui?.tokenWalk)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const focusedInteractId = useGameStore((state) => state.ui?.focusedInteractId)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const uiHidden = useGameStore((state) => state.ui?.uiHidden)
  const viewRole = useGameStore((state) => state.ui?.viewRole) || 'master'
  const objects = useGameStore((state) => state.objects)
  const environment = currentRoom?.map?.environment
  const atmosphere = currentRoom?.map?.atmosphere
  const hasEnvironment = Boolean(environment?.objectUrl)
  const showEnvironment = layers?.environment !== false
  const showTokens = layers?.tokens !== false
  const showObjects = layers?.objects !== false
  const hideChrome = viewRole === 'spectator' || uiHidden

  const envRef = useRef(null)
  const tokenTargetRef = useRef(null)
  const propTargetRef = useRef(null)
  const doorTargetRef = useRef(null)
  const smokeTargetRef = useRef(null)

  const [moveSpeed, setMoveSpeed] = useState(5)
  const [cameraRot, setCameraRot] = useState({ yaw: 0, pitch: 0, roll: 0 })

  // Aurora verde/amarela não deve ficar ligada por padrão (estado antigo persistido)
  React.useEffect(() => {
    if (atmosphere?.auroraEnabled) {
      setRoomAtmosphere({ auroraEnabled: false })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSpeedChange = React.useCallback((speed) => {
    setMoveSpeed(Number(speed.toFixed(speed >= 20 ? 0 : 1)))
  }, [])

  const handleRotationChange = React.useCallback((rot) => {
    setCameraRot(rot)
  }, [])

  const fpSpawn = useMemo(() => {
    if (currentPlayer?.position) {
      return [
        currentPlayer.position.x || 0,
        1.6,
        (currentPlayer.position.z || 0) + 2
      ]
    }
    return FP_SPAWN
  }, [currentPlayer?.position?.x, currentPlayer?.position?.z])

  if (!currentRoom) {
    return (
      <div className="map-container map-container--empty">
        Carregando sala...
      </div>
    )
  }

  const selectedIsToken = useMemo(
    () => (objects || []).some((o) => o.id === selectedTokenId && o.type === OBJECT_TYPES.TOKEN),
    [objects, selectedTokenId]
  )

  const focusedInteract = useMemo(() => {
    if (!focusedInteractId) return null
    return (objects || []).find((o) => o.id === focusedInteractId) || null
  }, [objects, focusedInteractId])

  const focusedDoor =
    focusedInteract?.type === OBJECT_TYPES.DOOR ? focusedInteract : null
  const focusedDocument =
    focusedInteract?.properties?.interaction?.type === 'document'
      ? focusedInteract
      : null

  return (
    <div
      className={`map-container${showEditor ? ' map-container--editor' : ''}${
        hideChrome ? ' map-container--display' : ''
      }`}
    >
      <Canvas shadows camera={{ position: FP_SPAWN, fov: 75 }}>
        <SceneAtmosphere atmosphere={atmosphere} />
        <ScenePostFX post={atmosphere?.post} />

        <FirstPersonControls
          eyeHeight={1.6}
          spawnPosition={fpSpawn}
          moveSpeed={moveSpeed}
          onSpeedChange={handleSpeedChange}
          onRotationChange={handleRotationChange}
        />

        {(!hasEnvironment || !showEnvironment) && (
          <DefaultFloor color={currentRoom.map?.floorColor || '#3a3a4a'} />
        )}

        {hasEnvironment && showEnvironment && (
          <EnvironmentErrorBoundary resetKey={environment.objectUrl}>
            <Suspense fallback={<MapLoadingFallback />}>
              <FbxEnvironment
                ref={envRef}
                key={`${environment.objectUrl}-lit-v3`}
                objectUrl={environment.objectUrl}
                scale={environment.scale ?? 0.01}
                position={environment.position || { x: 0, y: 0, z: 0 }}
                rotationY={environment.rotationY || 0}
              />
            </Suspense>
          </EnvironmentErrorBoundary>
        )}

        {showTokens && <MapTokens allowDrag targetRef={tokenTargetRef} />}

        {showObjects && <MapProps targetRef={propTargetRef} />}
        {showObjects && <MapDoors targetRef={doorTargetRef} />}
        {showObjects && <MapSmokeFx targetRef={smokeTargetRef} />}
        {showEditor && <MapLightMarkers />}
        <WorldInteract />
        <PaperFly3D />

        <MapWaypoints />

        <EditorGizmoBridge
          envRef={envRef}
          tokenRef={tokenTargetRef}
          propRef={propTargetRef}
          doorRef={doorTargetRef}
          smokeRef={smokeTargetRef}
        />
      </Canvas>

      <InteractionOverlay />

      {showEditor && <EditorToolbar />}

      {!showEditor && placeTokenMode && selectedTokenId && selectedTokenId !== 'environment' && (
        <div className="token-place-hint">Clique no chão para posicionar o NPC</div>
      )}

      {!showEditor && walkTokenMode && selectedIsToken && (
        <div className="token-place-hint">
          Modo andar · clique no chão para marcar o destino · X cancela
        </div>
      )}

      {!showEditor && !placeTokenMode && !walkTokenMode && tokenWalk && (
        <div className="token-place-hint">Andando até o destino… · X cancela a caminhada · Esc só a câmera</div>
      )}

      {!showEditor && !placeTokenMode && !walkTokenMode && !tokenWalk && selectedIsToken && (
        <div className="token-place-hint">
          NPC na lista · Colocar / Andar até (X) · clique no mapa não seleciona
        </div>
      )}

      {!showEditor && focusedDoor && (
        <div className="interact-hint">
          Segure e arraste · <kbd>F</kbd>
          {(Number(focusedDoor.properties?.openAmount) || 0) > 0.45
            ? ' fecha'
            : ' abre'}
          <span className="interact-hint-name">
            · {focusedDoor.properties?.name || 'Porta'}
          </span>
        </div>
      )}

      {!showEditor && !focusedDoor && focusedDocument && (
        <div className="interact-hint">
          <kbd>F</kbd>
          {' '}Ler ficha
          <span className="interact-hint-name">
            · {focusedDocument.properties?.interaction?.title ||
              focusedDocument.properties?.name ||
              'Documento'}
          </span>
        </div>
      )}

      {!showEditor &&
        !placeTokenMode &&
        !walkTokenMode &&
        !tokenWalk &&
        !selectedIsToken &&
        !focusedDoor &&
        !focusedDocument && (
        <div className="token-place-hint token-place-hint--soft">
          Clique pra travar o mouse · olhe o papel e aperte F · Esc fecha
        </div>
      )}

      <div className="camera-hud">
        <div className="camera-hud-stack">
          <div className="camera-rotation" title="Rotação da câmera (graus)">
            <span>Y {cameraRot.yaw}°</span>
            <span>P {cameraRot.pitch}°</span>
            <span>R {cameraRot.roll}°</span>
          </div>
          <div className="camera-speed">
            Velocidade: {moveSpeed}x
            <span className="camera-hint">
              {showEditor
                ? ' — Editor · clique no boneco/mapa · G/R/T gizmo · Esc'
                : ' — câmera · clique trava olhar · WASD · Q/E · F porta · R · Esc · (B = editor)'}
            </span>
          </div>
        </div>
      </div>

      <SceneTools />

      {environment?.name && !environment?.objectUrl && (
        <div className="map-reimport-hint">
          Ambiente &quot;{environment.name}&quot; precisa ser reimportado nesta sessão.
        </div>
      )}
    </div>
  )
}

export default Map3D
