import React, { useMemo } from 'react'
import { OBJECT_TYPES } from '../config/game'
import { getSmokePreset, SMOKE_PRESETS } from '../config/smokePresets'
import { listSheetSummaries, loadLibrary } from '../data/ordemParanormalSheet'
import { useGameStore } from '../stores/gameStore'

function num(value, fallback = 0) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function Field({ label, value, step = 0.01, onChange }) {
  return (
    <label className="transform-inspector-field">
      <span>{label}</span>
      <input
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}

/**
 * Inspector numérico Position / Rotation / Scale do alvo selecionado no editor.
 */
export function TransformInspector() {
  const showEditor = useGameStore((state) => state.ui?.showEditor)
  const selectedTokenId = useGameStore((state) => state.ui?.selectedTokenId)
  const transformMode = useGameStore((state) => state.ui?.transformMode) || 'translate'
  const environment = useGameStore((state) => state.currentRoom?.map?.environment)
  const objects = useGameStore((state) => state.objects)
  const setRoomEnvironment = useGameStore((state) => state.setRoomEnvironment)
  const moveToken = useGameStore((state) => state.moveToken)
  const setTokenScale = useGameStore((state) => state.setTokenScale)
  const updateObject = useGameStore((state) => state.updateObject)
  const selectToken = useGameStore((state) => state.selectToken)

  const selectedObj = useMemo(() => {
    if (!selectedTokenId || selectedTokenId === 'environment') return null
    return (objects || []).find((o) => o.id === selectedTokenId) || null
  }, [objects, selectedTokenId])

  if (!showEditor) return null

  const isEnv = selectedTokenId === 'environment'
  const isProp = selectedObj?.type === OBJECT_TYPES.PROP
  const isDoor = selectedObj?.type === OBJECT_TYPES.DOOR
  const isSmoke = selectedObj?.type === OBJECT_TYPES.FX_SMOKE
  const isToken = selectedObj?.type === OBJECT_TYPES.TOKEN
  const propGrounded = isProp && selectedObj?.properties?.grounded !== false
  const hasTarget = isEnv ? Boolean(environment?.objectUrl) : Boolean(selectedObj)

  const pos = isEnv
    ? {
        x: num(environment?.position?.x),
        y: num(environment?.position?.y),
        z: num(environment?.position?.z)
      }
    : {
        x: num(selectedObj?.position?.x),
        y: num(selectedObj?.position?.y),
        z: num(selectedObj?.position?.z)
      }

  const rotYDeg = isEnv
    ? Math.round((num(environment?.rotationY) * 180) / Math.PI)
    : Math.round((num(selectedObj?.rotation?.y) * 180) / Math.PI)

  const scaleVal = isEnv
    ? num(environment?.scale, 0.01)
    : num(selectedObj?.scale?.x, isProp ? 0.01 : 1)

  const setPos = (axis, value) => {
    if (!Number.isFinite(value)) return
    if (isEnv) {
      setRoomEnvironment({ position: { ...pos, [axis]: value } })
      return
    }
    if (!selectedObj) return
    if (isProp || isDoor || isSmoke) {
      // Porta no chão (Y=0); prop “no chão” mantém altura escolhida
      const nextY = isDoor ? 0 : axis === 'y' ? value : pos.y
      updateObject(selectedObj.id, {
        position: { ...pos, [axis]: isDoor && axis === 'y' ? 0 : value, y: nextY }
      })
      return
    }
    moveToken(selectedObj.id, { ...pos, [axis]: axis === 'y' ? 0 : value, y: 0 })
  }

  const setPropGrounded = (enabled) => {
    if (!selectedObj || !isProp) return
    updateObject(selectedObj.id, {
      properties: { ...selectedObj.properties, grounded: Boolean(enabled) }
    })
  }

  const setRotY = (degrees) => {
    if (!Number.isFinite(degrees)) return
    const radians = (degrees * Math.PI) / 180
    if (isEnv) {
      setRoomEnvironment({ rotationY: radians })
      return
    }
    if (!selectedObj) return
    updateObject(selectedObj.id, {
      rotation: {
        x: num(selectedObj.rotation?.x),
        y: radians,
        z: num(selectedObj.rotation?.z)
      }
    })
  }

  const setScale = (value) => {
    if (!Number.isFinite(value)) return
    if (isEnv) {
      setRoomEnvironment({ scale: Math.max(0.001, value) })
      return
    }
    if (!selectedObj) return
    if (isDoor) return
    if (isProp) {
      const next = Math.min(50, Math.max(0.001, value))
      updateObject(selectedObj.id, { scale: { x: next, y: next, z: next } })
      return
    }
    setTokenScale(selectedObj.id, value)
  }

  const targetName = isEnv
    ? 'Mapa (FBX)'
    : selectedObj?.properties?.name ||
      (isProp ? 'Modelo' : isDoor ? 'Porta' : isSmoke ? 'Fumaça' : 'Token')

  return (
    <section className="transform-inspector">
      <div className="transform-inspector-header">
        <strong>Valores</strong>
        <span className="transform-inspector-mode-tag">
          {transformMode === 'rotate' ? 'Girar' : transformMode === 'scale' ? 'Escala' : 'Mover'}
        </span>
      </div>

      {!hasTarget && (
        <p className="transform-inspector-empty">
          Clique no mapa/modelo, ou adicione FBX/GLB em Mapa → Modelos 3D.
        </p>
      )}

      {hasTarget && (
        <>
          <div className="transform-inspector-target">
            {targetName}
            <button
              type="button"
              className="sidebar-btn sidebar-btn--ghost transform-inspector-clear"
              onClick={() => selectToken(null)}
            >
              Soltar
            </button>
          </div>

          {isToken && (
            <label className="transform-inspector-field" style={{ display: 'block', marginBottom: 8 }}>
              <span>Ficha vinculada</span>
              <select
                value={selectedObj?.properties?.sheetId || ''}
                onChange={(e) => {
                  const sheetId = e.target.value || null
                  updateObject(selectedObj.id, {
                    properties: { ...selectedObj.properties, sheetId }
                  })
                }}
              >
                <option value="">— nenhuma —</option>
                {listSheetSummaries(loadLibrary()).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="transform-inspector-row">
            <Field
              label="X"
              value={Number(pos.x.toFixed(4))}
              step={0.01}
              onChange={(v) => setPos('x', v)}
            />
            <Field
              label="Y"
              value={Number(pos.y.toFixed(4))}
              step={0.01}
              onChange={(v) => setPos('y', v)}
            />
            <Field
              label="Z"
              value={Number(pos.z.toFixed(4))}
              step={0.01}
              onChange={(v) => setPos('z', v)}
            />
          </div>

          {isProp && (
            <label className="transform-inspector-check">
              <input
                type="checkbox"
                checked={propGrounded}
                onChange={(e) => setPropGrounded(e.target.checked)}
              />
              <span>No chão: arrastar / setas só XZ (desliga p/ subir no Y)</span>

            </label>
          )}

          {isSmoke && (
            <>
              <label className="transform-inspector-field">
                <span>Tipo</span>
                <select
                  value={selectedObj?.properties?.smokeType || 'cinza'}
                  onChange={(e) => {
                    const preset = getSmokePreset(e.target.value)
                    updateObject(selectedObj.id, {
                      properties: {
                        ...selectedObj.properties,
                        smokeType: preset.id,
                        color: preset.color,
                        intensity: preset.intensity,
                        size: preset.size
                      }
                    })
                  }}
                >
                  {SMOKE_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="transform-inspector-field">
                <span>Cor</span>
                <input
                  type="color"
                  value={selectedObj?.properties?.color || '#7a848f'}
                  onChange={(e) =>
                    updateObject(selectedObj.id, {
                      properties: {
                        ...selectedObj.properties,
                        color: e.target.value
                      }
                    })
                  }
                />
              </label>
              <div className="transform-inspector-row">
                <Field
                  label="Int."
                  value={Number(selectedObj?.properties?.intensity ?? 0.55)}
                  step={0.05}
                  onChange={(v) =>
                    updateObject(selectedObj.id, {
                      properties: {
                        ...selectedObj.properties,
                        intensity: Math.min(1, Math.max(0.05, v))
                      }
                    })
                  }
                />
                <Field
                  label="Tam."
                  value={Number(selectedObj?.properties?.size ?? 1)}
                  step={0.1}
                  onChange={(v) =>
                    updateObject(selectedObj.id, {
                      properties: {
                        ...selectedObj.properties,
                        size: Math.min(5, Math.max(0.2, v))
                      }
                    })
                  }
                />
              </div>
            </>
          )}


          <div className="transform-inspector-row">
            <Field label="Rot Y°" value={rotYDeg} step={0.5} onChange={setRotY} />
            {!isDoor && !isSmoke && (
              <Field
                label="Scale"
                value={Number(scaleVal.toFixed(isEnv || isProp ? 4 : 3))}
                step={isEnv || isProp ? 0.001 : 0.01}
                onChange={setScale}
              />
            )}
          </div>
        </>
      )}
    </section>
  )
}


export default TransformInspector
