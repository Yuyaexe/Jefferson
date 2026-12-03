import React, { useMemo } from 'react'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'

const MODES = [
  {
    id: 'translate',
    label: 'Mover',
    shortcut: 'G',
    title: 'Mover (G)',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 2v20M2 12h20" />
        <path d="M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3" />
      </svg>
    )
  },
  {
    id: 'rotate',
    label: 'Girar',
    shortcut: 'R',
    title: 'Rotacionar (R)',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 12a9 9 0 1 1-3-6.7" />
        <path d="M21 3v6h-6" />
      </svg>
    )
  },
  {
    id: 'scale',
    label: 'Escala',
    shortcut: 'T',
    title: 'Escalar (T)',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 14v6h6M20 10V4h-6" />
        <path d="M14 4l6 6M4 20l6-6" />
      </svg>
    )
  }
]

/**
 * Toolbar flutuante do modo editor: gizmo + ações rápidas.
 * Importar modelos fica no painel Mapa.
 */
export function EditorToolbar() {
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const transformMode = useGameStore((state) => state.ui?.transformMode) || 'translate'
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const environment = useGameStore((state) => state.currentRoom?.map?.environment)
  const objects = useGameStore((state) => state.objects)
  const setTransformMode = useGameStore((state) => state.setTransformMode)
  const selectToken = useGameStore((state) => state.selectToken)
  const setShowEditor = useGameStore((state) => state.setShowEditor)
  const setRoomEnvironment = useGameStore((state) => state.setRoomEnvironment)
  const updateObject = useGameStore((state) => state.updateObject)

  const selectedObj = useMemo(() => {
    if (!selectedTokenId || selectedTokenId === 'environment') return null
    return (objects || []).find((o) => o.id === selectedTokenId) || null
  }, [objects, selectedTokenId])

  const targetLabel = useMemo(() => {
    if (selectedTokenId === 'environment') {
      return environment?.name || 'Mapa FBX'
    }
    if (!selectedObj) return null
    return (
      selectedObj.properties?.name ||
      (selectedObj.type === OBJECT_TYPES.PROP
        ? 'Modelo'
        : selectedObj.type === OBJECT_TYPES.DOOR
          ? 'Porta'
          : 'Token')
    )
  }, [selectedTokenId, environment?.name, selectedObj])

  if (!showEditor) return null

  const hasEnv = Boolean(environment?.objectUrl)
  const hasSelection = Boolean(targetLabel)
  const isProp = selectedObj?.type === OBJECT_TYPES.PROP
  const isDoor = selectedObj?.type === OBJECT_TYPES.DOOR
  const isEnv = selectedTokenId === 'environment'

  const handleReset = () => {
    if (isEnv) {
      setRoomEnvironment({
        scale: 0.01,
        rotationY: 0,
        position: { x: 0, y: 0, z: 0 }
      })
      return
    }
    if (isDoor && selectedObj) {
      updateObject(selectedObj.id, {
        position: { x: 0, y: 0, z: -2 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }
      })
      return
    }
    if (isProp && selectedObj) {
      updateObject(selectedObj.id, {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 0.01, y: 0.01, z: 0.01 }
      })
    }
  }

  return (
    <div className="editor-toolbar" role="toolbar" aria-label="Ferramentas do editor">
      <div className="editor-toolbar-group">
        {MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            className={`editor-tool-btn${transformMode === mode.id ? ' is-active' : ''}`}
            title={mode.title}
            aria-pressed={transformMode === mode.id}
            onClick={() => setTransformMode(mode.id)}
          >
            <span className="editor-tool-btn-icon">{mode.icon}</span>
            <span className="editor-tool-btn-label">{mode.label}</span>
            <kbd className="editor-tool-btn-key">{mode.shortcut}</kbd>
          </button>
        ))}
      </div>

      <div className="editor-toolbar-divider" aria-hidden="true" />

      <div className="editor-toolbar-group">
        <button
          type="button"
          className={`editor-tool-btn${isEnv ? ' is-active' : ''}`}
          title="Selecionar o mapa FBX"
          disabled={!hasEnv}
          onClick={() => selectToken('environment')}
        >
          <span className="editor-tool-btn-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" />
              <path d="M9 4v14M15 6v14" />
            </svg>
          </span>
          <span className="editor-tool-btn-label">Mapa</span>
        </button>

        <button
          type="button"
          className="editor-tool-btn"
          title="Soltar seleção (Esc)"
          disabled={!hasSelection}
          onClick={() => selectToken(null)}
        >
          <span className="editor-tool-btn-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </span>
          <span className="editor-tool-btn-label">Soltar</span>
        </button>

        <button
          type="button"
          className="editor-tool-btn"
          title="Resetar transform"
          disabled={!isEnv && !isProp && !isDoor}
          onClick={handleReset}
        >
          <span className="editor-tool-btn-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 1 0 3-6.7" />
              <path d="M3 4v5h5" />
            </svg>
          </span>
          <span className="editor-tool-btn-label">Reset</span>
        </button>
      </div>

      <div className="editor-toolbar-divider" aria-hidden="true" />

      <div className="editor-toolbar-status">
        {hasSelection ? (
          <span className="editor-toolbar-target" title={targetLabel}>
            {targetLabel}
          </span>
        ) : (
          <span className="editor-toolbar-hint">Clique no mapa, modelo ou token</span>
        )}
        <button
          type="button"
          className="editor-tool-btn editor-tool-btn--exit"
          title="Sair do editor (B)"
          onClick={() => setShowEditor(false)}
        >
          Sair
        </button>
      </div>
    </div>
  )
}

export default EditorToolbar
