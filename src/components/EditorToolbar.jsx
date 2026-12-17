import React, { useEffect, useMemo } from 'react'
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
 */
export function EditorToolbar() {
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const transformMode = useGameStore((state) => state.ui?.transformMode) || 'translate'
  const transformSnap = useGameStore((state) => state.ui?.transformSnap)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const undoStack = useGameStore((state) => state.ui?.undoStack)
  const environment = useGameStore((state) => state.currentRoom?.map?.environment)
  const objects = useGameStore((state) => state.objects)
  const setTransformMode = useGameStore((state) => state.setTransformMode)
  const setTransformSnap = useGameStore((state) => state.setTransformSnap)
  const selectToken = useGameStore((state) => state.selectToken)
  const setShowEditor = useGameStore((state) => state.setShowEditor)
  const setRoomEnvironment = useGameStore((state) => state.setRoomEnvironment)
  const updateObject = useGameStore((state) => state.updateObject)
  const undo = useGameStore((state) => state.undo)
  const pullObjectToView = useGameStore((state) => state.pullObjectToView)
  const duplicateObject = useGameStore((state) => state.duplicateObject)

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
          : selectedObj.type === OBJECT_TYPES.FX_SMOKE
            ? 'Fumaça'
            : 'Token')
    )
  }, [selectedTokenId, environment?.name, selectedObj])

  useEffect(() => {
    if (!showEditor) return undefined
    const onKey = (event) => {
      const tag = event.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || event.target?.isContentEditable) return
      if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ' && !event.shiftKey) {
        event.preventDefault()
        undo()
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.code === 'KeyD') {
        event.preventDefault()
        duplicateObject()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showEditor, undo, duplicateObject])

  if (!showEditor) return null

  const hasEnv = Boolean(environment?.objectUrl)
  const hasSelection = Boolean(targetLabel)
  const isProp = selectedObj?.type === OBJECT_TYPES.PROP
  const isDoor = selectedObj?.type === OBJECT_TYPES.DOOR
  const isSmoke = selectedObj?.type === OBJECT_TYPES.FX_SMOKE
  const isToken = selectedObj?.type === OBJECT_TYPES.TOKEN
  const isEnv = selectedTokenId === 'environment'
  const canDup = Boolean(selectedObj)
  const canPull = Boolean(selectedObj)
  const anim = selectedObj?.properties?.animation || { playing: true, loop: true }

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
    if ((isProp || isSmoke) && selectedObj) {
      updateObject(selectedObj.id, {
        position: { x: 0, y: isSmoke ? 0.5 : 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: isSmoke
          ? { x: 1, y: 1, z: 1 }
          : { x: 0.01, y: 0.01, z: 0.01 }
      })
    }
  }

  const setAnim = (patch) => {
    if (!selectedObj || !isProp) return
    updateObject(selectedObj.id, {
      properties: {
        ...selectedObj.properties,
        animation: { ...anim, ...patch }
      }
    })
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
          className="editor-tool-btn"
          title="Desfazer (Ctrl+Z)"
          disabled={!undoStack?.length}
          onClick={() => undo()}
        >
          <span className="editor-tool-btn-label">Undo</span>
          <kbd className="editor-tool-btn-key">Z</kbd>
        </button>
        <button
          type="button"
          className={`editor-tool-btn${transformSnap ? ' is-active' : ''}`}
          title="Ímã / snap (opcional)"
          aria-pressed={Boolean(transformSnap)}
          onClick={() => setTransformSnap(!transformSnap)}
        >
          <span className="editor-tool-btn-label">Ímã</span>
        </button>
        <button
          type="button"
          className="editor-tool-btn"
          title="Duplicar (Ctrl+D)"
          disabled={!canDup}
          onClick={() => duplicateObject()}
        >
          <span className="editor-tool-btn-label">Duplicar</span>
          <kbd className="editor-tool-btn-key">D</kbd>
        </button>
        <button
          type="button"
          className="editor-tool-btn"
          title="Puxar objeto para a frente da câmera"
          disabled={!canPull}
          onClick={() => pullObjectToView()}
        >
          <span className="editor-tool-btn-label">Puxar</span>
        </button>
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
          <span className="editor-tool-btn-label">Mapa</span>
        </button>

        <button
          type="button"
          className="editor-tool-btn"
          title="Soltar seleção (Esc)"
          disabled={!hasSelection}
          onClick={() => selectToken(null)}
        >
          <span className="editor-tool-btn-label">Soltar</span>
        </button>

        <button
          type="button"
          className="editor-tool-btn"
          title="Resetar transform"
          disabled={!isEnv && !isProp && !isDoor && !isSmoke}
          onClick={handleReset}
        >
          <span className="editor-tool-btn-label">Reset</span>
        </button>
      </div>

      {isProp && (
        <>
          <div className="editor-toolbar-divider" aria-hidden="true" />
          <div className="editor-toolbar-group">
            <button
              type="button"
              className="editor-tool-btn"
              title="Play / Pause animação"
              onClick={() => setAnim({ playing: !anim.playing })}
            >
              <span className="editor-tool-btn-label">
                {anim.playing === false ? 'Play' : 'Pause'}
              </span>
            </button>
            <button
              type="button"
              className={`editor-tool-btn${anim.loop !== false ? ' is-active' : ''}`}
              title="Loop da animação"
              onClick={() => setAnim({ loop: anim.loop === false })}
            >
              <span className="editor-tool-btn-label">Loop</span>
            </button>
          </div>
        </>
      )}

      <div className="editor-toolbar-divider" aria-hidden="true" />

      <div className="editor-toolbar-status">
        {hasSelection ? (
          <span className="editor-toolbar-target" title={targetLabel}>
            {targetLabel}
            {isToken ? ' · token' : ''}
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
