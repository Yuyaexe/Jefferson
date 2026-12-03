import React, { useMemo, useRef, useState } from 'react'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'
import { importFbxFile } from '../services/assetService'

/**
 * Editor do mestre: ambiente FBX + modelos 3D extras.
 * @param {{ compactTransforms?: boolean }} props — no modo editor, esconde sliders do mapa
 */
export function RoomEditor({ compactTransforms = false }) {
  const mapInputRef = useRef(null)
  const propInputRef = useRef(null)
  const [error, setError] = useState(null)
  const [busyMap, setBusyMap] = useState(false)
  const [busyProp, setBusyProp] = useState(false)

  const environment = useGameStore((state) => state.currentRoom?.map?.environment)
  const objects = useGameStore((state) => state.objects)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const setRoomEnvironment = useGameStore((state) => state.setRoomEnvironment)
  const clearRoomEnvironment = useGameStore((state) => state.clearRoomEnvironment)
  const selectToken = useGameStore((state) => state.selectToken)
  const setShowEditor = useGameStore((state) => state.setShowEditor)
  const addProp = useGameStore((state) => state.addProp)
  const addZuzuPaperProp = useGameStore((state) => state.addZuzuPaperProp)
  const addTestDoor = useGameStore((state) => state.addTestDoor)
  const removeObject = useGameStore((state) => state.removeObject)
  const goToObject = useGameStore((state) => state.goToObject)

  const props = useMemo(
    () => (objects || []).filter((o) => o.type === OBJECT_TYPES.PROP),
    [objects]
  )
  const doors = useMemo(
    () => (objects || []).filter((o) => o.type === OBJECT_TYPES.DOOR),
    [objects]
  )

  const handleMapFileChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setBusyMap(true)
    setError(null)
    try {
      const meta = await importFbxFile(file)
      setRoomEnvironment(meta)
    } catch (err) {
      setError(err?.message || 'Não foi possível importar o FBX.')
    } finally {
      setBusyMap(false)
    }
  }

  const handlePropFileChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setBusyProp(true)
    setError(null)
    try {
      const meta = await importFbxFile(file)
      const baseName = meta.name?.replace(/\.fbx$/i, '') || 'Modelo'
      const isPaperTablet = /paper[_\s-]?and[_\s-]?tablet/i.test(baseName)
      addProp({
        name: baseName,
        assetId: meta.assetId,
        objectUrl: meta.objectUrl,
        scale: isPaperTablet ? 0.015 : 0.01,
        position: { x: 0, y: isPaperTablet ? 0.02 : 0, z: 0 },
        interactive: isPaperTablet,
        interaction: isPaperTablet
          ? {
              type: 'document',
              title: 'Ficha — Zuzu',
              pages: [
                '/interactions/zuzu/zuzu_ficha_p1.png',
                '/interactions/zuzu/zuzu_ficha_p2.png'
              ]
            }
          : null
      })
    } catch (err) {
      setError(err?.message || 'Não foi possível adicionar o modelo.')
    } finally {
      setBusyProp(false)
    }
  }

  const handleScale = (value) => {
    setRoomEnvironment({ scale: Number(value) })
  }

  const handleRotation = (value) => {
    const degrees = Number(value)
    setRoomEnvironment({ rotationY: (degrees * Math.PI) / 180 })
  }

  const handlePosition = (axis, value) => {
    const n = Number(value)
    if (!Number.isFinite(n)) return
    const prev = environment?.position || { x: 0, y: 0, z: 0 }
    setRoomEnvironment({
      position: { ...prev, [axis]: n }
    })
  }

  const handleResetTransform = () => {
    setRoomEnvironment({
      scale: 0.01,
      rotationY: 0,
      position: { x: 0, y: 0, z: 0 }
    })
  }

  const handleRemove = () => {
    if (selectedTokenId === 'environment') selectToken(null)
    clearRoomEnvironment()
    setError(null)
  }

  const handleSelectMap = () => {
    if (!environment?.objectUrl) return
    setShowEditor(true)
    selectToken('environment')
  }

  const handleSelectProp = (id) => {
    setShowEditor(true)
    selectToken(id)
  }

  const rotationDegrees = Math.round(((environment?.rotationY || 0) * 180) / Math.PI)
  const scaleValue = environment?.scale ?? 0.01
  const pos = environment?.position || { x: 0, y: 0, z: 0 }
  const isEnvSelected = selectedTokenId === 'environment'

  return (
    <section className="sidebar-section room-editor">
      <div className="sidebar-section-header">
        <h3 className="sidebar-section-title">Mapa 3D</h3>
        <span className="sidebar-badge sidebar-badge--muted">FBX</span>
      </div>
      <p className="sidebar-hint">
        Ambiente da cena e modelos extras. No editor (chave), use o gizmo para mover/escalar.
      </p>

      <input
        ref={mapInputRef}
        type="file"
        accept=".fbx,model/fbx,application/octet-stream"
        hidden
        onChange={handleMapFileChange}
      />
      <input
        ref={propInputRef}
        type="file"
        accept=".fbx,model/fbx,application/octet-stream"
        hidden
        onChange={handlePropFileChange}
      />

      <button
        type="button"
        className="sidebar-btn sidebar-btn--outline"
        onClick={() => {
          setError(null)
          mapInputRef.current?.click()
        }}
        disabled={busyMap}
      >
        {busyMap ? 'Importando…' : environment?.objectUrl ? 'Trocar ambiente FBX' : 'Importar ambiente FBX'}
      </button>

      {environment?.name && (
        <div className="env-file-chip" title={environment.name}>
          <span className="env-file-icon" aria-hidden="true">
            ▣
          </span>
          <span className="env-file-name">
            {environment.name}
            {!environment.objectUrl && ' (reimportar)'}
          </span>
        </div>
      )}

      {error && <div className="env-error">{error}</div>}

      {environment?.objectUrl && (
        <div className="editor-panel env-controls">
          <button
            type="button"
            className={`sidebar-btn${isEnvSelected && showEditor ? ' sidebar-btn--primary' : ' sidebar-btn--ghost'}`}
            onClick={handleSelectMap}
          >
            {isEnvSelected && showEditor ? 'Mapa selecionado' : 'Selecionar mapa'}
          </button>

          {!compactTransforms && (
            <>
              <div className="editor-field editor-field--xyz">
                <label>Posição</label>
                <div className="editor-xyz-row">
                  {['x', 'y', 'z'].map((axis) => (
                    <label key={axis} className="editor-xyz-cell">
                      <span>{axis.toUpperCase()}</span>
                      <input
                        type="number"
                        step="0.1"
                        value={Number((pos[axis] || 0).toFixed(3))}
                        onChange={(e) => handlePosition(axis, e.target.value)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="editor-field">
                <label>
                  Escala
                  <span className="editor-field-value">{scaleValue.toFixed(3)}</span>
                </label>
                <input
                  type="range"
                  min="0.001"
                  max="1"
                  step="0.001"
                  value={scaleValue}
                  onChange={(e) => handleScale(e.target.value)}
                />
              </div>

              <div className="editor-field">
                <label>
                  Rotação Y
                  <span className="editor-field-value">{rotationDegrees}°</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="1"
                  value={rotationDegrees}
                  onChange={(e) => handleRotation(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="editor-actions">
            <button type="button" className="sidebar-btn sidebar-btn--ghost" onClick={handleResetTransform}>
              Reset
            </button>
            <button type="button" className="sidebar-btn sidebar-btn--danger" onClick={handleRemove}>
              Remover
            </button>
          </div>
        </div>
      )}

      <div className="room-props-block">
        <div className="sidebar-section-header">
          <h3 className="sidebar-section-title">Modelos 3D</h3>
          <span className="sidebar-badge sidebar-badge--muted">{props.length}</span>
        </div>
        <p className="sidebar-hint">
          Props FBX extras. No chão: X/Z mantêm a altura; use o eixo Y p/ alinhar rodas.
        </p>

        <button
          type="button"
          className="sidebar-btn sidebar-btn--primary"
          onClick={() => {
            setError(null)
            propInputRef.current?.click()
          }}
          disabled={busyProp}
        >
          {busyProp ? 'Importando…' : 'Adicionar modelo FBX'}
        </button>

        <button
          type="button"
          className="sidebar-btn sidebar-btn--outline"
          onClick={() => {
            setError(null)
            addZuzuPaperProp({ x: 0, y: 0.02, z: 0 })
          }}
          title="Coloca paper_and_tablet com a ficha Zuzu (clique fora do editor para abrir)"
        >
          Papel + ficha Zuzu
        </button>

        <button
          type="button"
          className="sidebar-btn sidebar-btn--outline"
          onClick={() => {
            setError(null)
            addTestDoor({ x: 0, y: 0, z: -2 })
          }}
          title="Porta de teste: no modo câmera, F ou clique para abrir/fechar"
        >
          Porta (teste)
        </button>

        {props.length === 0 && doors.length === 0 ? (
          <p className="sidebar-empty">Nenhum modelo na cena.</p>
        ) : (
          <ul className="room-props-list">
            {props.map((prop) => {
              const selected = selectedTokenId === prop.id
              return (
                <li key={prop.id} className={`room-props-item${selected ? ' is-selected' : ''}`}>
                  <button
                    type="button"
                    className="room-props-select"
                    onClick={() => handleSelectProp(prop.id)}
                    title="Selecionar no editor"
                  >
                    <span className="room-props-name">{prop.properties?.name || 'Modelo'}</span>
                    {!prop.properties?.objectUrl && (
                      <span className="room-props-missing">reimportar</span>
                    )}
                  </button>
                  <button
                    type="button"
                    className="token-goto-btn"
                    title="Ir até o modelo"
                    onClick={() => goToObject(prop.id)}
                  >
                    Ir
                  </button>
                  <button
                    type="button"
                    className="sidebar-btn sidebar-btn--danger room-props-remove"
                    title="Remover modelo"
                    onClick={() => removeObject(prop.id)}
                  >
                    ✕
                  </button>
                </li>
              )
            })}
            {doors.map((door) => {
              const selected = selectedTokenId === door.id
              return (
                <li key={door.id} className={`room-props-item${selected ? ' is-selected' : ''}`}>
                  <button
                    type="button"
                    className="room-props-select"
                    onClick={() => handleSelectProp(door.id)}
                    title="Selecionar no editor"
                  >
                    <span className="room-props-name">
                      {door.properties?.name || 'Porta'}
                      {door.properties?.open ? ' (aberta)' : ''}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="token-goto-btn"
                    title="Ir até a porta"
                    onClick={() => goToObject(door.id)}
                  >
                    Ir
                  </button>
                  <button
                    type="button"
                    className="sidebar-btn sidebar-btn--danger room-props-remove"
                    title="Remover porta"
                    onClick={() => removeObject(door.id)}
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}

export default RoomEditor
