import React, { useCallback, useEffect, useState } from 'react'
import { OBJECT_TYPES } from '../config/game'
import { useGameStore } from '../stores/gameStore'
import { sceneSaveService } from '../services/sceneSaveService'

function formatWhen(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('pt-BR')
  } catch {
    return iso
  }
}

function sceneObjectStats(scene) {
  const list = scene.objects || scene.map?.entities || []
  let tokens = 0
  let props = 0
  let doors = 0
  for (const obj of list) {
    if (obj?.type === OBJECT_TYPES.TOKEN) tokens += 1
    else if (obj?.type === OBJECT_TYPES.PROP) props += 1
    else if (obj?.type === OBJECT_TYPES.DOOR) doors += 1
  }
  const parts = []
  if (tokens) parts.push(`${tokens} NPC${tokens === 1 ? '' : 's'}`)
  if (props) parts.push(`${props} prop${props === 1 ? '' : 's'}`)
  if (doors) parts.push(`${doors} porta${doors === 1 ? '' : 's'}`)
  if (Array.isArray(scene.tokenFolders) && scene.tokenFolders.length) {
    parts.push(`${scene.tokenFolders.length} pasta${scene.tokenFolders.length === 1 ? '' : 's'}`)
  }
  return parts.length ? parts.join(' · ') : 'vazia'
}

/**
 * Painel único: salvar + lista com carregar/deletar (sem abas).
 */
export function ScenesPanel() {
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
    const trimmed = name.trim()
    if (!trimmed) return

    if (sceneSaveService.hasSceneName(trimmed)) {
      const ok = window.confirm(
        `Já existe uma cena chamada "${trimmed}". Sobrescrever?`
      )
      if (!ok) return
    }

    try {
      const saved = saveCurrentScene(trimmed)
      setMessage(`Cena "${saved.name}" salva.`)
      setName(saved.name)
      refresh()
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
      const missingProps = (useGameStore.getState().objects || []).some(
        (obj) =>
          obj?.type === OBJECT_TYPES.PROP &&
          (obj?.properties?.name || obj?.properties?.assetId) &&
          !obj?.properties?.objectUrl
      )
      const missingSprites = (useGameStore.getState().objects || []).some(
        (obj) => obj?.properties?.imageName && !obj?.properties?.imageUrl
      )
      if (missingMap || missingProps || missingSprites) {
        setMessage(
          `Cena "${loaded.name}" carregada, mas faltam arquivos. Abra Mapa e use Reimportar…`
        )
      } else {
        setMessage(`Cena "${loaded.name}" carregada.`)
      }
    } catch (err) {
      setError(err?.message || 'Não foi possível carregar.')
    }
  }

  const handleMissingReimport = () => {
    window.dispatchEvent(
      new CustomEvent('rpg:open-tools-panel', {
        detail: { panel: 'mapa', reimportEnvironment: true }
      })
    )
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
      <div className="scenes-save">
        <p className="sidebar-hint">
          Guarda neste navegador: mapa, clima, NPCs, props, portas, locais e pastas
          de tokens.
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
        <label className="sidebar-btn sidebar-btn--ghost" style={{ cursor: 'pointer', marginTop: 8 }}>
          Importar JSON
          <input
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              clearFeedback()
              try {
                const text = await file.text()
                const saved = sceneSaveService.importSceneJson(text)
                setMessage(`Importada: ${saved.name}`)
                refresh()
              } catch (err) {
                setError(err?.message || 'Falha ao importar')
              }
            }}
          />
        </label>
      </div>

      {message && (
        <div className="scenes-feedback scenes-feedback--ok">
          <p style={{ margin: 0 }}>{message}</p>
          {/Reimportar/i.test(message) && (
            <button
              type="button"
              className="sidebar-btn sidebar-btn--primary"
              style={{ marginTop: 8 }}
              onClick={handleMissingReimport}
            >
              Ir para Reimportar…
            </button>
          )}
        </div>
      )}
      {error && <p className="scenes-feedback scenes-feedback--err">{error}</p>}

      <div className="scenes-list-wrap">
        <div className="sidebar-section-label">
          Saves existentes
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
                    {sceneObjectStats(scene)}
                    {scene.map?.environment?.name
                      ? ` · ${scene.map.environment.name}`
                      : ''}
                  </span>
                </div>
                <div className="scenes-item-actions">
                  <button
                    type="button"
                    className="sidebar-btn sidebar-btn--ghost scenes-item-action"
                    onClick={() => handleLoad(scene.id)}
                  >
                    Carregar
                  </button>
                  <button
                    type="button"
                    className="sidebar-btn sidebar-btn--ghost scenes-item-action"
                    onClick={() => {
                      try {
                        sceneSaveService.downloadScene(scene.id)
                        setMessage(`Exportado: ${scene.name}`)
                      } catch (err) {
                        setError(err?.message || 'Falha ao exportar')
                      }
                    }}
                  >
                    Exportar
                  </button>
                  <button
                    type="button"
                    className="sidebar-btn sidebar-btn--danger scenes-item-action"
                    onClick={() => handleDelete(scene.id, scene.name)}
                  >
                    Deletar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default ScenesPanel
