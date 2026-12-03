import React, { useCallback, useEffect, useState } from 'react'
import { useGameStore } from '../stores/gameStore'

function formatWhen(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('pt-BR')
  } catch {
    return iso
  }
}

/**
 * Painel para guardar / carregar / deletar cenas nomeadas.
 */
export function ScenesPanel() {
  const [tab, setTab] = useState('carregar')
  const [scenes, setScenes] = useState([])
  const [name, setName] = useState('')
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)

  const currentRoom = useGameStore((state) => state.currentRoom)
  const listSavedScenes = useGameStore((state) => state.listSavedScenes)
  const saveCurrentScene = useGameStore((state) => state.saveCurrentScene)
  const loadSavedScene = useGameStore((state) => state.loadSavedScene)
  const deleteSavedScene = useGameStore((state) => state.deleteSavedScene)

  const refresh = useCallback(() => {
    setScenes(listSavedScenes())
  }, [listSavedScenes])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    setName((prev) => prev || currentRoom?.name || '')
  }, [currentRoom?.name])

  const clearFeedback = () => {
    setMessage(null)
    setError(null)
  }

  const handleSave = () => {
    clearFeedback()
    try {
      const saved = saveCurrentScene(name.trim())
      setMessage(`Cena "${saved.name}" salva.`)
      setName(saved.name)
      refresh()
      setTab('carregar')
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar.')
    }
  }

  const handleLoad = async (sceneId) => {
    clearFeedback()
    try {
      const loaded = await loadSavedScene(sceneId)
      const env = useGameStore.getState().currentRoom?.map?.environment
      const missingMap = Boolean(env?.name && !env?.objectUrl)
      const missingSprites = (useGameStore.getState().objects || []).some(
        (obj) => obj?.properties?.imageName && !obj?.properties?.imageUrl
      )
      if (missingMap || missingSprites) {
        setMessage(
          `Cena "${loaded.name}" carregada, mas faltam arquivos antigos (salvos antes da persistência). Reimporte o mapa/sprites se precisar.`
        )
      } else {
        setMessage(`Cena "${loaded.name}" carregada com mapa e tokens.`)
      }
    } catch (err) {
      setError(err?.message || 'Não foi possível carregar.')
    }
  }

  const handleDelete = (sceneId, sceneName) => {
    clearFeedback()
    if (!window.confirm(`Deletar a cena "${sceneName}"?`)) return
    try {
      deleteSavedScene(sceneId)
      setMessage(`Cena "${sceneName}" removida.`)
      refresh()
    } catch (err) {
      setError(err?.message || 'Não foi possível deletar.')
    }
  }

  return (
    <div className="scenes-panel">
      <div className="scenes-tabs" role="tablist" aria-label="Cenas">
        {[
          { id: 'carregar', label: 'Carregar' },
          { id: 'salvar', label: 'Salvar' },
          { id: 'deletar', label: 'Deletar' }
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`scenes-tab${tab === item.id ? ' is-active' : ''}`}
            onClick={() => {
              clearFeedback()
              setTab(item.id)
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {message && <p className="scenes-feedback scenes-feedback--ok">{message}</p>}
      {error && <p className="scenes-feedback scenes-feedback--err">{error}</p>}

      {tab === 'salvar' && (
        <div className="scenes-save">
          <p className="sidebar-hint">
            Guarda mapa, clima e tokens (incluindo FBX e sprites) neste navegador.
          </p>
          <label className="scenes-label" htmlFor="scene-save-name">
            Nome da cena
          </label>
          <input
            id="scene-save-name"
            type="text"
            className="sidebar-input"
            placeholder="Ex.: Arena final"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave()
            }}
          />
          <button
            type="button"
            className="sidebar-btn sidebar-btn--primary"
            onClick={handleSave}
            disabled={!name.trim()}
          >
            Salvar cena
          </button>
        </div>
      )}

      {(tab === 'carregar' || tab === 'deletar') && (
        <div className="scenes-list-wrap">
          <div className="sidebar-section-label">
            {tab === 'carregar' ? 'Saves existentes' : 'Escolha para deletar'}
            <span className="sidebar-badge sidebar-badge--muted">{scenes.length}</span>
          </div>

          {scenes.length === 0 ? (
            <p className="sidebar-empty">Nenhuma cena salva ainda.</p>
          ) : (
            <ul className="scenes-list">
              {scenes.map((scene) => (
                <li key={scene.id} className="scenes-item">
                  <div className="scenes-item-meta">
                    <strong className="scenes-item-name">{scene.name}</strong>
                    <span className="scenes-item-date">
                      {formatWhen(scene.updatedAt || scene.createdAt)}
                    </span>
                    <span className="scenes-item-stats">
                      {(scene.objects || scene.map?.entities || []).length} tokens
                      {scene.map?.environment?.name ? ` · ${scene.map.environment.name}` : ''}
                    </span>
                  </div>
                  {tab === 'carregar' ? (
                    <button
                      type="button"
                      className="sidebar-btn sidebar-btn--ghost scenes-item-action"
                      onClick={() => handleLoad(scene.id)}
                    >
                      Carregar
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="sidebar-btn sidebar-btn--danger scenes-item-action"
                      onClick={() => handleDelete(scene.id, scene.name)}
                    >
                      Deletar
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default ScenesPanel
