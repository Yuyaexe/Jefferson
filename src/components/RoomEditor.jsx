import React, { useEffect, useMemo, useRef, useState } from 'react'
import { OBJECT_TYPES } from '../config/game'
import { getSmokePreset, SMOKE_PRESETS } from '../config/smokePresets'
import { useGameStore } from '../stores/gameStore'
import {
  defaultScaleForFormat,
  detectModelFormat,
  importModelBundle,
  importModelFile
} from '../services/assetService'

/** Aceita tudo no diálogo; validamos no JS (Windows às vezes bloqueia .fbx no accept) */
const MODEL_ACCEPT = '*/*'

/**
 * Editor do mestre: ambiente FBX/GLB + modelos 3D extras + fumaça.
 * Listas de mapa/modelos ficam em Camadas.
 */
export function RoomEditor() {
  const mapInputRef = useRef(null)
  const propInputRef = useRef(null)
  const reimportPropIdRef = useRef(null)
  const [error, setError] = useState(null)
  const [info, setInfo] = useState(null)
  const [busyMap, setBusyMap] = useState(false)
  const [busyProp, setBusyProp] = useState(false)

  const environment = useGameStore((state) => state.currentRoom?.map?.environment)
  const objects = useGameStore((state) => state.objects)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const setRoomEnvironment = useGameStore((state) => state.setRoomEnvironment)
  const addProp = useGameStore((state) => state.addProp)
  const updateObject = useGameStore((state) => state.updateObject)
  const addZuzuPaperProp = useGameStore((state) => state.addZuzuPaperProp)
  const addTestDoor = useGameStore((state) => state.addTestDoor)
  const addSmokeFx = useGameStore((state) => state.addSmokeFx)
  const goToObject = useGameStore((state) => state.goToObject)
  const goToMap = useGameStore((state) => state.goToMap)

  const selectedSmoke = useMemo(() => {
    if (!selectedTokenId) return null
    return (
      (objects || []).find(
        (o) => o.id === selectedTokenId && o.type === OBJECT_TYPES.FX_SMOKE
      ) || null
    )
  }, [objects, selectedTokenId])

  const envNeedsReimport = Boolean(environment?.name && !environment?.objectUrl)

  useEffect(() => {
    const onReimportEnv = () => {
      setError(null)
      mapInputRef.current?.click()
    }
    window.addEventListener('rpg:reimport-environment', onReimportEnv)
    return () => window.removeEventListener('rpg:reimport-environment', onReimportEnv)
  }, [])

  const handleMapFileChange = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return

    setBusyMap(true)
    setError(null)
    setInfo(null)
    try {
      const roomId = useGameStore.getState().currentRoom?.id
      const prev = useGameStore.getState().currentRoom?.map?.environment
      const meta =
        files.length > 1 || String(files[0]?.name || '').toLowerCase().endsWith('.zip')
          ? await importModelBundle(files, {
              roomId,
              assetId: prev?.assetId || undefined
            })
          : await importModelFile(files[0], {
              roomId,
              assetId: prev?.assetId || undefined
            })
      const format = meta.format || detectModelFormat(meta)
      setRoomEnvironment({
        ...meta,
        scale: prev?.scale ?? meta.scale,
        position: prev?.position || meta.position,
        rotationY: prev?.rotationY ?? meta.rotationY
      })
      if (!prev?.objectUrl) {
        goToMap()
      }
      if (format === 'fbx' && !meta.textureMap) {
        setInfo(
          'Ambiente FBX sem texturas externas. Selecione o .fbx junto com PNG/JPG (ou .zip / .glb).'
        )
      } else if (meta.textureCount) {
        setInfo(
          `Ambiente importado (${meta.textureCount} textura${meta.textureCount === 1 ? '' : 's'}).`
        )
      }
    } catch (err) {
      setError(err?.message || 'Não foi possível importar o modelo.')
    } finally {
      setBusyMap(false)
    }
  }

  const handlePropFileChange = async (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (!files.length) return

    const reimportId = reimportPropIdRef.current
    reimportPropIdRef.current = null

    setBusyProp(true)
    setError(null)
    setInfo(null)
    try {
      const roomId = useGameStore.getState().currentRoom?.id
      const existing = reimportId
        ? (useGameStore.getState().objects || []).find((o) => o.id === reimportId)
        : null

      const meta = await importModelBundle(files, {
        roomId,
        assetId: existing?.properties?.assetId || undefined
      })
      const format = meta.format || detectModelFormat(meta)
      const baseName =
        meta.name?.replace(/\.(fbx|glb|gltf)$/i, '') ||
        existing?.properties?.name ||
        'Modelo'

      if (existing) {
        updateObject(existing.id, {
          properties: {
            name: existing.properties?.name || baseName,
            format,
            assetId: meta.assetId,
            remoteUrl: meta.remoteUrl,
            objectUrl: meta.objectUrl,
            textureMap: meta.textureMap || null,
            animation: existing.properties?.animation || {
              playing: true,
              loop: true
            }
          }
        })
        const texWarn =
          format === 'fbx' && !meta.textureMap
            ? ' Sem texturas — selecione .fbx + PNG/JPG ou use .glb.'
            : ''
        setInfo(`Modelo “${baseName}” reimportado.${texWarn}`)
        goToObject(existing.id)
        return
      }

      const isPaperTablet = /paper[_\s-]?and[_\s-]?tablet/i.test(baseName)
      const created = addProp({
        name: baseName,
        assetId: meta.assetId,
        remoteUrl: meta.remoteUrl,
        objectUrl: meta.objectUrl,
        format,
        textureMap: meta.textureMap || null,
        animation: { playing: true, loop: true },
        forceNew: true,
        scale: isPaperTablet ? 0.015 : defaultScaleForFormat(format),
        position: isPaperTablet ? { x: 0, y: 0.02, z: 0 } : null,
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
      if (!created) {
        setError('Falha ao criar o prop (sem URL do arquivo).')
        return
      }
      const texNote =
        format === 'fbx' && !meta.textureMap
          ? ' Sem texturas — selecione o .fbx junto com PNG/JPG (ou .zip / .glb).'
          : meta.textureCount
            ? ` (${meta.textureCount} textura${meta.textureCount === 1 ? '' : 's'})`
            : ''
      setInfo(
        `Modelo “${created.properties?.name || baseName}” adicionado na sua frente.${texNote}`
      )
      goToObject(created.id)
    } catch (err) {
      console.error('Import prop:', err)
      setError(err?.message || 'Não foi possível adicionar o modelo.')
    } finally {
      setBusyProp(false)
    }
  }

  const openEnvPicker = () => {
    setError(null)
    mapInputRef.current?.click()
  }

  const setSmokeProp = (key, value) => {
    if (!selectedSmoke) return
    updateObject(selectedSmoke.id, {
      properties: {
        ...selectedSmoke.properties,
        [key]: value
      }
    })
  }

  const applySmokeType = (typeId) => {
    if (!selectedSmoke) return
    const preset = getSmokePreset(typeId)
    updateObject(selectedSmoke.id, {
      properties: {
        ...selectedSmoke.properties,
        smokeType: preset.id,
        name: selectedSmoke.properties?.name || `Fumaça ${preset.label}`,
        color: preset.color,
        intensity: preset.intensity,
        size: preset.size
      }
    })
  }

  return (
    <section className="sidebar-section room-editor">
      <div className="sidebar-section-header">
        <h3 className="sidebar-section-title">Mapa 3D</h3>
        <span className="sidebar-badge sidebar-badge--muted">FBX / GLB</span>
      </div>
      <p className="sidebar-hint">
        Preferência: <strong>.glb</strong> (texturas embutidas). FBX: selecione o .fbx +
        PNG/JPG juntos, ou um .zip. Listas em Camadas · gizmo no editor (B).
      </p>

      <input
        ref={mapInputRef}
        type="file"
        accept={MODEL_ACCEPT}
        multiple
        hidden
        onChange={handleMapFileChange}
      />
      <input
        ref={propInputRef}
        type="file"
        accept={MODEL_ACCEPT}
        multiple
        hidden
        onChange={handlePropFileChange}
      />

      {envNeedsReimport ? (
        <button
          type="button"
          className="sidebar-btn sidebar-btn--primary"
          onClick={openEnvPicker}
          disabled={busyMap}
        >
          {busyMap ? 'Importando…' : 'Reimportar ambiente…'}
        </button>
      ) : (
        <button
          type="button"
          className="sidebar-btn sidebar-btn--outline"
          onClick={openEnvPicker}
          disabled={busyMap}
        >
          {busyMap
            ? 'Importando…'
            : environment?.objectUrl
              ? 'Trocar ambiente (FBX/GLB)'
              : 'Importar ambiente (FBX/GLB)'}
        </button>
      )}

      {environment?.name && (
        <div className="env-file-chip" title={environment.name}>
          <span className="env-file-icon" aria-hidden="true">
            ▣
          </span>
          <span className="env-file-name">
            {environment.name}
            {envNeedsReimport && ' — arquivo ausente'}
          </span>
        </div>
      )}

      {error && <div className="env-error">{error}</div>}
      {info && !error && (
        <div className="env-file-chip" style={{ marginTop: 8 }}>
          <span className="env-file-name">{info}</span>
        </div>
      )}

      <div className="room-props-block">
        <div className="sidebar-section-header">
          <h3 className="sidebar-section-title">Modelos 3D</h3>
        </div>
        <p className="sidebar-hint">
          Preferido .glb. FBX+texturas: multi-seleção ou .zip. Seleção e listas em Camadas.
        </p>

        <button
          type="button"
          className="sidebar-btn sidebar-btn--primary"
          onClick={() => {
            setError(null)
            setInfo(null)
            reimportPropIdRef.current = null
            propInputRef.current?.click()
          }}
          disabled={busyProp}
        >
          {busyProp ? 'Importando…' : 'Adicionar modelo (GLB / FBX+texturas)'}
        </button>

        <button
          type="button"
          className="sidebar-btn sidebar-btn--outline"
          onClick={() => {
            setError(null)
            addZuzuPaperProp({ x: 0, y: 0.02, z: 0 })
          }}
          title="Coloca paper_and_tablet com a ficha Zuzu"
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
      </div>

      <div className="room-props-block">
        <div className="sidebar-section-header">
          <h3 className="sidebar-section-title">Fumaça</h3>
        </div>
        <p className="sidebar-hint">
          Clique num tipo para colocar na frente da câmera. Depois mova com o gizmo.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 6,
            marginBottom: 8
          }}
        >
          {SMOKE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="sidebar-btn sidebar-btn--outline"
              style={{ display: 'flex', alignItems: 'center', gap: 8, justify: 'left' }}
              onClick={() => {
                setError(null)
                addSmokeFx(preset.id)
              }}
              title={`Colocar fumaça ${preset.label}`}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 999,
                  background: preset.color,
                  flexShrink: 0
                }}
              />
              {preset.label}
            </button>
          ))}
        </div>

        {selectedSmoke ? (
          <div className="editor-panel env-controls" style={{ marginTop: 10 }}>
            <div className="env-file-chip">
              <span className="env-file-name">
                {selectedSmoke.properties?.name || 'Fumaça'} (selecionada)
              </span>
            </div>
            <div className="editor-field">
              <label>
                Tipo
                <select
                  value={selectedSmoke.properties?.smokeType || 'cinza'}
                  onChange={(e) => applySmokeType(e.target.value)}
                  style={{ marginLeft: 8 }}
                >
                  {SMOKE_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="editor-field">
              <label>
                Cor
                <input
                  type="color"
                  value={selectedSmoke.properties?.color || '#7a848f'}
                  onChange={(e) => setSmokeProp('color', e.target.value)}
                  style={{ marginLeft: 8, verticalAlign: 'middle' }}
                />
              </label>
            </div>
            <div className="editor-field">
              <label>
                Intensidade
                <span className="editor-field-value">
                  {Number(selectedSmoke.properties?.intensity ?? 0.55).toFixed(2)}
                </span>
              </label>
              <input
                type="range"
                min="0.05"
                max="1"
                step="0.05"
                value={Number(selectedSmoke.properties?.intensity ?? 0.55)}
                onChange={(e) => setSmokeProp('intensity', Number(e.target.value))}
              />
            </div>
            <div className="editor-field">
              <label>
                Tamanho
                <span className="editor-field-value">
                  {Number(selectedSmoke.properties?.size ?? 1).toFixed(2)}
                </span>
              </label>
              <input
                type="range"
                min="0.2"
                max="5"
                step="0.1"
                value={Number(selectedSmoke.properties?.size ?? 1)}
                onChange={(e) => setSmokeProp('size', Number(e.target.value))}
              />
            </div>
          </div>
        ) : (
          <p className="sidebar-empty">Selecione uma fumaça nas Camadas para personalizar.</p>
        )}
      </div>
    </section>
  )
}

export default RoomEditor
