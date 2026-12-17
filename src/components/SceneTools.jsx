import React, { useEffect, useRef, useState } from 'react'
import { useGameStore } from '../stores/gameStore'
import { AtmospherePanel } from './AtmospherePanel'
import { TokensDock } from './TokensDock'
import { LayersPanel } from './LayersPanel'
import { RoomEditor } from './RoomEditor'
import { PlayerList } from './PlayerList'
import { ScenesPanel } from './ScenesPanel'
import { TransformInspector } from './TransformInspector'
import { WaypointsPanel } from './WaypointsPanel'

function isTypingTarget(target) {
  const tag = target?.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable
}

const PANEL_POS_KEY = 'rpg-tools-panel-pos'
const DEFAULT_PANEL_POS = { x: 56, y: 12 }

function readPanelPos() {
  try {
    const raw = sessionStorage.getItem(PANEL_POS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
      return { x: parsed.x, y: parsed.y }
    }
  } catch {
    /* ignore */
  }
  return null
}

function writePanelPos(pos) {
  try {
    sessionStorage.setItem(PANEL_POS_KEY, JSON.stringify(pos))
  } catch {
    /* ignore */
  }
}

const ICONS = {
  jogadores: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M22 21v-2a3.5 3.5 0 0 0-2.5-3.35" />
      <path d="M16.5 3.7a3.5 3.5 0 0 1 0 6.6" />
    </svg>
  ),
  clima: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.3-1.7A3.5 3.5 0 0 0 7 18z" />
    </svg>
  ),
  tokens: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="7" r="3.5" />
      <path d="M5 20c1.5-3.5 4-5 7-5s5.5 1.5 7 5" />
    </svg>
  ),
  camadas: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 2l9 5-9 5-9-5 9-5z" />
      <path d="M3 12l9 5 9-5" />
      <path d="M3 17l9 5 9-5" />
    </svg>
  ),
  mapa: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" />
      <path d="M9 4v14M15 6v14" />
    </svg>
  ),
  locais: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 21s7-4.5 7-11a7 7 0 1 0-14 0c0 6.5 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  ),
  cenas: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <path d="M17 21v-8H7v8" />
      <path d="M7 3v5h8" />
    </svg>
  ),
  editor: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  )
}

/** Trilho compacto: só ícones (tooltip no hover) */
const RAIL = [
  { id: 'jogadores', label: 'Jogadores', icon: ICONS.jogadores },
  { id: 'clima', label: 'Clima', icon: ICONS.clima, masterOnly: true },
  { id: 'tokens', label: 'Tokens', icon: ICONS.tokens },
  { id: 'camadas', label: 'Camadas', icon: ICONS.camadas },
  { id: 'mapa', label: 'Mapa', icon: ICONS.mapa, masterOnly: true },
  { id: 'locais', label: 'Locais', icon: ICONS.locais },
  { id: 'cenas', label: 'Cenas', icon: ICONS.cenas, masterOnly: true }
]

const TITLES = {
  jogadores: 'Jogadores',
  clima: 'Clima',
  tokens: 'Tokens',
  camadas: 'Camadas',
  mapa: 'Mapa 3D',
  locais: 'Locais',
  cenas: 'Cenas'
}

const HINTS = {
  jogadores: 'Quem está na mesa',
  clima: 'Dia, noite, chuva e luzes',
  tokens: 'NPCs e sprites no mapa',
  camadas: 'Mostrar / ocultar camadas',
  mapa: 'Ambiente, modelos, fumaça',
  locais: 'Waypoints da câmera',
  cenas: 'Salvar e carregar a mesa'
}

/**
 * Dock lateral + painel flutuante arrastável.
 * Tecla M abre/fecha · B liga o editor.
 */
export function SceneTools() {
  const [open, setOpen] = useState(false)
  const [panel, setPanel] = useState('mapa')
  const [panelPos, setPanelPos] = useState(() => readPanelPos() || DEFAULT_PANEL_POS)
  const isMaster = useGameStore((state) => state.currentPlayer?.isMaster)
  const viewRole = useGameStore((state) => state.ui?.viewRole) || 'master'
  const toolsPanelSize = useGameStore((state) => state.ui?.toolsPanelSize)
  const setToolsPanelSize = useGameStore((state) => state.setToolsPanelSize)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const toggleEditor = useGameStore((state) => state.toggleEditor)
  const resizingRef = useRef(null)
  const draggingRef = useRef(null)
  const panelPosRef = useRef(panelPos)
  panelPosRef.current = panelPos
  const masterUi = isMaster && viewRole === 'master'

  const panelWidth = toolsPanelSize?.width || 360
  const panelHeight = toolsPanelSize?.height || 560

  const openPanel = (id) => {
    if (document.pointerLockElement) document.exitPointerLock?.()
    if (open && panel === id) {
      setOpen(false)
      return
    }
    setPanel(id)
    setOpen(true)
  }

  useEffect(() => {
    const onKeyDown = (event) => {
      if (isTypingTarget(event.target)) return
      if (event.code === 'KeyM' && !event.repeat) {
        event.preventDefault()
        if (document.pointerLockElement) document.exitPointerLock?.()
        setOpen((prev) => !prev)
        return
      }
      if (masterUi && event.code === 'KeyB' && !event.repeat) {
        event.preventDefault()
        if (document.pointerLockElement) document.exitPointerLock?.()
        const wasOn = useGameStore.getState().ui?.showEditor
        toggleEditor()
        if (!wasOn) {
          setPanel('mapa')
          setOpen(true)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [masterUi, toggleEditor])

  useEffect(() => {
    const onOpenTools = (event) => {
      const id = event.detail?.panel || 'mapa'
      if (document.pointerLockElement) document.exitPointerLock?.()
      setPanel(id)
      setOpen(true)
      if (event.detail?.reimportEnvironment) {
        window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent('rpg:reimport-environment'))
        }, 50)
      }
    }
    window.addEventListener('rpg:open-tools-panel', onOpenTools)
    return () => window.removeEventListener('rpg:open-tools-panel', onOpenTools)
  }, [])

  useEffect(() => {
    const onMove = (event) => {
      const drag = draggingRef.current
      if (drag) {
        const next = {
          x: Math.max(8, drag.origX + (event.clientX - drag.startX)),
          y: Math.max(8, drag.origY + (event.clientY - drag.startY))
        }
        panelPosRef.current = next
        setPanelPos(next)
        return
      }
      const resize = resizingRef.current
      if (!resize) return
      const width = resize.startW + (event.clientX - resize.startX)
      const height = resize.startH + (event.clientY - resize.startY)
      setToolsPanelSize({ width, height })
    }
    const onUp = () => {
      if (draggingRef.current) {
        writePanelPos(panelPosRef.current)
        draggingRef.current = null
        document.body.classList.remove('is-dragging-panel')
      }
      if (resizingRef.current) {
        resizingRef.current = null
        document.body.classList.remove('is-resizing-panel')
      }
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [setToolsPanelSize])

  const startPanelDrag = (event) => {
    if (event.button !== 0) return
    if (event.target.closest('button') || event.target.closest('kbd')) return
    event.preventDefault()
    draggingRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      origX: panelPosRef.current.x,
      origY: panelPosRef.current.y
    }
    document.body.classList.add('is-dragging-panel')
  }

  const startResize = (event) => {
    event.preventDefault()
    event.stopPropagation()
    resizingRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      startW: panelWidth,
      startH: panelHeight
    }
    document.body.classList.add('is-resizing-panel')
  }

  if (viewRole === 'spectator' || viewRole === 'player') {
    return null
  }

  const railItems = RAIL.filter((item) => !item.masterOnly || masterUi)

  const panelTitle = TITLES[panel] || 'Painel'
  const panelHint = HINTS[panel] || ''

  return (
    <div
      className={`atm-shell scene-tools scene-tools--dock scene-tools--floating${
        open ? ' atm-shell--open' : ''
      }${showEditor ? ' scene-tools--editor-on' : ''}`}
    >
      <nav className="atm-rail atm-rail--compact" aria-label="Ferramentas da mesa">
        {railItems.map((item) => {
          const active = open && panel === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`atm-rail-btn${active ? ' atm-rail-btn--active' : ''}`}
              title={item.label}
              aria-label={item.label}
              aria-pressed={active}
              onClick={() => openPanel(item.id)}
            >
              {item.icon}
            </button>
          )
        })}
        {masterUi && (
          <button
            type="button"
            className={`atm-rail-btn atm-rail-btn--editor${
              showEditor ? ' atm-rail-btn--editor-on' : ''
            }`}
            title={showEditor ? 'Sair do editor (B)' : 'Modo editor (B)'}
            aria-label="Editor"
            aria-pressed={Boolean(showEditor)}
            onClick={() => {
              if (document.pointerLockElement) document.exitPointerLock?.()
              const next = !showEditor
              toggleEditor()
              if (next) {
                setPanel('mapa')
                setOpen(true)
              }
            }}
          >
            {ICONS.editor}
          </button>
        )}
      </nav>

      {open && (
        <div
          className={`atm-panel scene-tools-panel scene-tools-panel--resizable scene-tools-panel--float${
            panel === 'tokens' || panel === 'cenas' ? ' scene-tools-panel--wide' : ''
          }${showEditor && panel === 'mapa' ? ' scene-tools-panel--editor' : ''}`}
          style={{
            width: panelWidth,
            height: panelHeight,
            left: panelPos.x,
            top: panelPos.y
          }}
        >
          <div
            className="atm-panel-header atm-panel-header--dock atm-panel-header--drag"
            onPointerDown={startPanelDrag}
            title="Arrastar painel"
          >
            <div className="atm-panel-header-text">
              <strong className="atm-panel-title">
                {panelTitle}
                {showEditor && panel === 'mapa' ? ' · Editor' : ''}
              </strong>
              {panelHint && <span className="atm-panel-hint">{panelHint}</span>}
            </div>
            <div className="atm-panel-header-actions">
              <kbd className="atm-rail-kbd" title="Fechar (M)">
                M
              </kbd>
              <button
                type="button"
                className="atm-close"
                onClick={() => setOpen(false)}
                title="Fechar"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="scene-tools-panel-body">
            {panel === 'mapa' && masterUi ? (
              <div className="scene-tools-scroll">
                {showEditor && <TransformInspector />}
                <div className="scene-tools-embed">
                  <RoomEditor />
                </div>
              </div>
            ) : (
              <>
                {panel === 'jogadores' && (
                  <div className="scene-tools-embed">
                    <PlayerList embedded />
                  </div>
                )}
                {panel === 'clima' && masterUi && <AtmospherePanel />}
                {panel === 'clima' && !masterUi && (
                  <div className="atm-panel-body">
                    <p className="atm-note">Só o mestre controla o clima.</p>
                  </div>
                )}
                {panel === 'tokens' && <TokensDock />}
                {panel === 'camadas' && (
                  <div className="scene-tools-embed">
                    <LayersPanel embedded />
                  </div>
                )}
                {panel === 'locais' && (
                  <div className="scene-tools-embed">
                    <WaypointsPanel embedded />
                  </div>
                )}
                {panel === 'cenas' && masterUi && (
                  <div className="scene-tools-embed">
                    <ScenesPanel />
                  </div>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            className="scene-tools-resize"
            title="Arrastar para redimensionar"
            aria-label="Redimensionar painel"
            onPointerDown={startResize}
          />
        </div>
      )}
    </div>
  )
}

export default SceneTools
