import React, { useMemo } from 'react'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'

const LAYER_DEFS = [
  { id: 'environment', label: 'Ambiente (FBX)' },
  { id: 'tokens', label: 'NPCs' },
  { id: 'objects', label: 'Modelos 3D' }
]

function VisibilityToggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      className={`layers-vis-btn${checked ? '' : ' is-off'}`}
      title={checked ? `Ocultar ${label}` : `Mostrar ${label}`}
      aria-label={checked ? `Ocultar ${label}` : `Mostrar ${label}`}
      aria-pressed={checked}
      onClick={onChange}
    >
      {checked ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a19.5 19.5 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c7 0 11 7 11 7a19.37 19.37 0 0 1-2.16 3.19" />
          <path d="M14.12 14.12a3 3 0 0 1-4.24-4.24" />
          <path d="M1 1l22 22" />
        </svg>
      )}
    </button>
  )
}

/**
 * Painel de camadas: visibilidade por camada e por item + ir / deletar.
 */
export function LayersPanel({ embedded = false } = {}) {
  const objects = useGameStore((state) => state.objects)
  const layers = useGameStore((state) => state.ui?.layers)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const selectedTokenIds = useGameStore((state) => state.ui?.selectedTokenIds) || []
  const toggleLayer = useGameStore((state) => state.toggleLayer)
  const toggleObjectVisible = useGameStore((state) => state.toggleObjectVisible)
  const goToObject = useGameStore((state) => state.goToObject)
  const selectToken = useGameStore((state) => state.selectToken)
  const selectTokenRange = useGameStore((state) => state.selectTokenRange)
  const removeObject = useGameStore((state) => state.removeObject)
  const clearRoomEnvironment = useGameStore((state) => state.clearRoomEnvironment)
  const environment = useGameStore((state) => state.currentRoom?.map?.environment)
  const goToPosition = useGameStore((state) => state.goToPosition)

  const npcs = useMemo(
    () => (objects || []).filter((obj) => obj.type === OBJECT_TYPES.TOKEN),
    [objects]
  )
  const otherObjects = useMemo(
    () => (objects || []).filter((obj) => obj.type !== OBJECT_TYPES.TOKEN),
    [objects]
  )

  const handleGoToEnvironment = () => {
    const pos = environment?.position || { x: 0, y: 0, z: 0 }
    goToPosition(
      { x: pos.x || 0, y: 1.6, z: (pos.z || 0) + 8 },
      { x: pos.x || 0, y: 1, z: pos.z || 0 }
    )
  }

  return (
    <section className={`sidebar-section layers-panel${embedded ? ' layers-panel--embedded' : ''}`}>
      {!embedded && (
        <div className="sidebar-section-header">
          <h3 className="sidebar-section-title">Camadas</h3>
        </div>
      )}
      <p className="sidebar-hint">
        Desligue camadas ou cada NPC/objeto individualmente.
      </p>

      <ul className="layers-toggles">
        {LAYER_DEFS.map((layer) => {
          const visible = layers?.[layer.id] !== false
          return (
            <li key={layer.id}>
              <label className="layers-toggle">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={() => toggleLayer(layer.id)}
                />
                <span>{layer.label}</span>
              </label>
            </li>
          )
        })}
      </ul>

      <div className="layers-section">
        <div className="sidebar-section-label">Ambiente</div>
        {environment?.name ? (
          <div className="layers-row">
            <div className="layers-item layers-item--static">
              <span className="layers-name">{environment.name}</span>
            </div>
            <button
              type="button"
              className="token-goto-btn"
              title="Ir até o ambiente"
              aria-label="Ir até o ambiente"
              onClick={handleGoToEnvironment}
            >
              Ir
            </button>
            <button
              type="button"
              className="sidebar-btn sidebar-btn--danger room-props-remove"
              title="Remover ambiente"
              aria-label="Remover ambiente"
              onClick={() => {
                if (selectedTokenId === 'environment') selectToken(null)
                clearRoomEnvironment()
              }}
            >
              ✕
            </button>
          </div>
        ) : (
          <p className="sidebar-empty">Nenhum FBX importado.</p>
        )}
      </div>

      <div className="layers-section">
        <div className="sidebar-section-label">
          NPCs
          <span className="sidebar-badge sidebar-badge--muted">{npcs.length}</span>
        </div>
        {npcs.length === 0 ? (
          <p className="sidebar-empty">Nenhum NPC.</p>
        ) : (
          <ul className="layers-list">
            {npcs.map((npc) => {
              const visible = npc.visible !== false
              const selected =
                selectedTokenId === npc.id || selectedTokenIds.includes(npc.id)
              return (
                <li key={npc.id} className={`layers-row${visible ? '' : ' is-hidden-item'}`}>
                  <VisibilityToggle
                    checked={visible}
                    label={npc.properties?.name || 'NPC'}
                    onChange={() => toggleObjectVisible(npc.id)}
                  />
                  <button
                    type="button"
                    className={`layers-item${selected ? ' is-selected' : ''}`}
                    onClick={(e) => {
                      if (e.shiftKey) {
                        selectTokenRange(
                          npcs.map((n) => n.id),
                          npc.id
                        )
                        return
                      }
                      if (e.ctrlKey || e.metaKey) {
                        selectToken(npc.id, { mode: 'toggle' })
                        return
                      }
                      selectToken(
                        selectedTokenId === npc.id && selectedTokenIds.length <= 1
                          ? null
                          : npc.id
                      )
                    }}
                  >
                    {npc.properties?.imageUrl ? (
                      <img
                        src={npc.properties.imageUrl}
                        alt=""
                        className="layers-thumb"
                      />
                    ) : (
                      <span
                        className="layers-dot"
                        style={{
                          backgroundColor: npc.properties?.color || '#ff6b6b'
                        }}
                      />
                    )}
                    <span className="layers-name">
                      {npc.properties?.name || 'NPC'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="token-goto-btn"
                    title="Câmera 3ª pessoa"
                    aria-label="Câmera 3ª pessoa"
                    onClick={() => goToObject(npc.id)}
                  >
                    Ir
                  </button>
                  <button
                    type="button"
                    className="sidebar-btn sidebar-btn--danger room-props-remove"
                    title="Remover NPC"
                    aria-label="Remover NPC"
                    onClick={() => removeObject(npc.id)}
                  >
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="layers-section">
        <div className="sidebar-section-label">
          Modelos 3D
          <span className="sidebar-badge sidebar-badge--muted">{otherObjects.length}</span>
        </div>
        {otherObjects.length === 0 ? (
          <p className="sidebar-empty">Nenhum modelo. No editor, use + Modelo.</p>
        ) : (
          <ul className="layers-list">
            {otherObjects.map((obj) => {
              const visible = obj.visible !== false
              return (
                <li key={obj.id} className={`layers-row${visible ? '' : ' is-hidden-item'}`}>
                  <VisibilityToggle
                    checked={visible}
                    label={obj.properties?.name || obj.type || 'Objeto'}
                    onChange={() => toggleObjectVisible(obj.id)}
                  />
                  <button
                    type="button"
                    className={`layers-item${selectedTokenId === obj.id ? ' is-selected' : ''}`}
                    onClick={() => selectToken(selectedTokenId === obj.id ? null : obj.id)}
                  >
                    <span className="layers-name">
                      {obj.properties?.name || obj.type || 'Objeto'}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="token-goto-btn"
                    title="Ir até o objeto"
                    aria-label="Ir até o objeto"
                    onClick={() => goToObject(obj.id)}
                  >
                    Ir
                  </button>
                  <button
                    type="button"
                    className="sidebar-btn sidebar-btn--danger room-props-remove"
                    title="Remover"
                    aria-label="Remover"
                    onClick={() => removeObject(obj.id)}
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

export default LayersPanel
