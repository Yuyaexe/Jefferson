import React, { useMemo, useState } from 'react'
import { useGameStore } from '../stores/gameStore'

/**
 * Locais presetados do mapa (waypoints de câmera).
 */
export function WaypointsPanel({ embedded = false } = {}) {
  const [nameDraft, setNameDraft] = useState('')
  const waypoints = useGameStore((state) => state.currentRoom?.map?.waypoints)
  const addWaypointFromCamera = useGameStore((state) => state.addWaypointFromCamera)
  const renameWaypoint = useGameStore((state) => state.renameWaypoint)
  const removeWaypoint = useGameStore((state) => state.removeWaypoint)
  const goToWaypoint = useGameStore((state) => state.goToWaypoint)
  const isMaster = useGameStore((state) => state.currentPlayer?.isMaster)

  const list = useMemo(
    () => (Array.isArray(waypoints) ? waypoints : []),
    [waypoints]
  )

  const handleAdd = () => {
    if (document.pointerLockElement) document.exitPointerLock?.()
    const created = addWaypointFromCamera(nameDraft)
    if (created) setNameDraft('')
  }

  return (
    <section className={`sidebar-section waypoints-panel${embedded ? ' waypoints-panel--embedded' : ''}`}>
      {!embedded && (
        <div className="sidebar-section-header">
          <h3 className="sidebar-section-title">Locais</h3>
        </div>
      )}

      <p className="sidebar-hint">
        Salve a posição atual da câmera e volte a ela com um clique.
      </p>

      {isMaster && (
        <div className="waypoints-add">
          <input
            type="text"
            className="waypoints-input"
            placeholder="Nome do local"
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                handleAdd()
              }
            }}
          />
          <button type="button" className="sidebar-btn sidebar-btn--primary" onClick={handleAdd}>
            Salvar posição
          </button>
        </div>
      )}

      {list.length === 0 ? (
        <p className="sidebar-empty">Nenhum local salvo.</p>
      ) : (
        <ul className="waypoints-list">
          {list.map((wp) => (
            <li key={wp.id} className="waypoints-item">
              {isMaster ? (
                <input
                  type="text"
                  className="waypoints-name"
                  value={wp.name || ''}
                  title="Renomear"
                  onChange={(event) => renameWaypoint(wp.id, event.target.value)}
                />
              ) : (
                <span className="waypoints-name-static">{wp.name || 'Local'}</span>
              )}
              <button
                type="button"
                className="token-goto-btn"
                title="Ir até o local"
                onClick={() => {
                  if (document.pointerLockElement) document.exitPointerLock?.()
                  goToWaypoint(wp.id)
                }}
              >
                Ir
              </button>
              {isMaster && (
                <button
                  type="button"
                  className="sidebar-btn sidebar-btn--danger waypoints-remove"
                  title="Remover local"
                  onClick={() => removeWaypoint(wp.id)}
                >
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default WaypointsPanel
