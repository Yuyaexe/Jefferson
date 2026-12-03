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

const RAIL = [
  {
    id: 'jogadores',
    label: 'Jogadores',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="3.5" />
        <path d="M22 21v-2a3.5 3.5 0 0 0-2.5-3.35" />
        <path d="M16.5 3.7a3.5 3.5 0 0 1 0 6.6" />
      </svg>
    )
  },
  {
    id: 'clima',
    label: 'Clima',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.3-1.7A3.5 3.5 0 0 0 7 18z" />
      </svg>
    )
  },
  {
    id: 'tokens',
    label: 'Tokens',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="7" r="3.5" />
        <path d="M5 20c1.5-3.5 4-5 7-5s5.5 1.5 7 5" />
      </svg>
    )
  },
  {
    id: 'camadas',
    label: 'Camadas',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
      </svg>
    )
  },
  {
    id: 'mapa',
    label: 'Mapa',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" />
        <path d="M9 4v14M15 6v14" />
      </svg>
    ),
    masterOnly: true
  },
  {
    id: 'locais',
    label: 'Locais',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 21s7-4.5 7-11a7 7 0 1 0-14 0c0 6.5 7 11 7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    )
  },
  {
    id: 'cenas',
    label: 'Cenas',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
        <path d="M17 21v-8H7v8" />
        <path d="M7 3v5h8" />
      </svg>
    ),
    masterOnly: true
  }
]

const TITLES = {
  jogadores: 'Jogadores',
  clima: 'Clima',
  tokens: 'Tokens',
  camadas: 'Camadas',
  mapa: 'Mapa',
  locais: 'Locais',
  cenas: 'Cenas'
}

/**
 * Trilho lateral unificado (clima compacto + tokens + camadas + mapa).
 * Tecla M abre/fecha.
 */
export function SceneTools() {
  const [open, setOpen] = useState(false)
  const [panel, setPanel] = useState('tokens')
  const isMaster = useGameStore((state) => state.currentPlayer?.isMaster)
  const toolsPanelSize = useGameStore((state) => state.ui?.toolsPanelSize)
  const setToolsPanelSize = useGameStore((state) => state.setToolsPanelSize)
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const toggleEditor = useGameStore((state) => state.toggleEditor)
  const resizingRef = useRef(null)

  const panelWidth = toolsPanelSize?.width || 340
  const panelHeight = toolsPanelSize?.height || 520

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
      // Tecla B: liga/desliga modo editor (mestre) — sem abrir painel FBX
      if (isMaster && event.code === 'KeyB' && !event.repeat) {
        event.preventDefault()
        if (document.pointerLockElement) document.exitPointerLock?.()
        toggleEditor()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isMaster, toggleEditor])

  useEffect(() => {
    const onMove = (event) => {
      const drag = resizingRef.current
      if (!drag) return
      const width = drag.startW + (event.clientX - drag.startX)
      const height = drag.startH + (event.clientY - drag.startY)
      setToolsPanelSize({ width, height })
    }
    const onUp = () => {
      resizingRef.current = null
      document.body.classList.remove('is-resizing-panel')
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [setToolsPanelSize])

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

  const railItems = RAIL.filter((item) => !item.masterOnly || isMaster)

  return (
    <div className={`atm-shell scene-tools ${open ? 'atm-shell--open' : ''}`}>
      <div className="atm-rail atm-rail--compact">
        {railItems.map((item) => {
          const active = open && panel === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`atm-rail-btn${active ? ' atm-rail-btn--active' : ''}`}
              title={item.label}
              onClick={() => openPanel(item.id)}
            >
              {item.icon}
            </button>
          )
        })}
        {isMaster && (
          <button
            type="button"
            className={`atm-rail-btn atm-rail-btn--editor${showEditor ? ' atm-rail-btn--editor-on' : ''}`}
            title={showEditor ? 'Sair do editor (B)' : 'Modo editor (B) — gizmo no mapa'}
            onClick={() => {
              if (document.pointerLockElement) document.exitPointerLock?.()
              toggleEditor()
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
          </button>
        )}
      </div>

      {open && (
        <div
          className={`atm-panel scene-tools-panel scene-tools-panel--resizable${
            panel === 'tokens' || panel === 'cenas' ? ' scene-tools-panel--wide' : ''
          }${showEditor && panel === 'mapa' ? ' scene-tools-panel--editor' : ''}`}
          style={{ width: panelWidth, height: panelHeight }}
        >
          <div className="atm-panel-header">
            <strong>
              {TITLES[panel] || 'Painel'}
              {showEditor && panel === 'mapa' ? ' · Editor' : ''}
            </strong>
            <button type="button" className="atm-close" onClick={() => setOpen(false)} title="Fechar">
              ✕
            </button>
          </div>

          <div className="scene-tools-panel-body">
            {panel === 'mapa' && isMaster ? (
              <div className="scene-tools-scroll">
                {showEditor && <TransformInspector />}
                <div className="scene-tools-embed">
                  <RoomEditor compactTransforms={showEditor} />
                </div>
              </div>
            ) : (
              <>
                {panel === 'jogadores' && (
                  <div className="scene-tools-embed">
                    <PlayerList embedded />
                  </div>
                )}
                {panel === 'clima' && isMaster && <AtmospherePanel />}
                {panel === 'clima' && !isMaster && (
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
                {panel === 'cenas' && isMaster && (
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
