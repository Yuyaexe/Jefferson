import React, { useState } from 'react'
import { useGameStore, DEFAULT_ATMOSPHERE, DEFAULT_POST } from '../stores/gameStore'
import { cameraPoseRef } from '../utils/cameraPoseRef'
import { createId } from '../utils/uuid'

/** Posição na frente da câmera (+ altura) e alvo no chão à frente. */
function poseFromCamera(height = 4.5) {
  const pose = cameraPoseRef.current
  if (!pose || typeof pose.x !== 'number') {
    return {
      position: { x: 0, y: height, z: 0 },
      target: { x: 0, y: 0, z: -2 }
    }
  }
  const look = pose.lookAt || { x: pose.x, y: pose.y, z: pose.z - 1 }
  const dx = look.x - pose.x
  const dz = look.z - pose.z
  const len = Math.hypot(dx, dz) || 1
  const fx = dx / len
  const fz = dz / len
  const dist = 4
  return {
    position: {
      x: pose.x + fx * dist,
      y: height,
      z: pose.z + fz * dist
    },
    target: {
      x: pose.x + fx * (dist + 2),
      y: 0.05,
      z: pose.z + fz * (dist + 2)
    }
  }
}

const SUB_TABS = [
  { id: 'clima', label: 'Clima' },
  { id: 'luz', label: 'Luz' },
  { id: 'focos', label: 'Focos' },
  { id: 'ceu', label: 'Céu' },
  { id: 'nevoa', label: 'Névoa' },
  { id: 'pos', label: 'Pós' },
  { id: 'efeitos', label: 'FX' }
]

const DAY_OPTIONS = [
  { value: 'dawn', label: 'Amanhecer' },
  { value: 'day', label: 'Dia' },
  { value: 'dusk', label: 'Entardecer' },
  { value: 'night', label: 'Noite' }
]

const WEATHER_OPTIONS = [
  { value: 'clear', label: 'Limpo' },
  { value: 'cloudy', label: 'Nublado' },
  { value: 'rain', label: 'Chuva' },
  { value: 'storm', label: 'Tempestade' },
  { value: 'snow', label: 'Neve' }
]

const MAX_LIGHTS = 5

const SKY_PRESETS = [
  {
    id: 'blue',
    label: 'Céu azul',
    patch: {
      dayState: 'day',
      weather: 'clear',
      deepNight: false,
      fillLight: 1,
      iblStrength: 1,
      exposure: 1,
      skyColor: '#4d9be8',
      ambientTone: '#c8d6ff',
      ambientIntensity: 0.45,
      sunIntensity: 1.15,
      sunColor: '#fff6d6',
      fogEnabled: true,
      fogColor: '#9bb7d4',
      fogDensity: 0.01,
      auroraEnabled: false,
      smokeEnabled: false
    }
  },
  {
    id: 'sunset',
    label: 'Pôr do sol',
    patch: {
      dayState: 'dusk',
      weather: 'clear',
      deepNight: false,
      fillLight: 1,
      iblStrength: 1,
      exposure: 1,
      skyColor: '#f0a878',
      ambientTone: '#ffd2b0',
      ambientIntensity: 0.4,
      sunIntensity: 1.1,
      sunColor: '#ff9a50',
      fogEnabled: true,
      fogColor: '#a88870',
      fogDensity: 0.01,
      auroraEnabled: false,
      smokeEnabled: false
    }
  },
  {
    id: 'night',
    label: 'Noite',
    patch: {
      dayState: 'night',
      weather: 'clear',
      deepNight: false,
      fillLight: 1,
      iblStrength: 1,
      exposure: 1,
      skyColor: '#182448',
      ambientTone: '#9aacd8',
      ambientIntensity: 0.42,
      sunIntensity: 0.45,
      nightDarkness: 0.35,
      moonIntensity: 0.55,
      moonColor: '#b4c4ff',
      fogEnabled: true,
      fogColor: '#243048',
      fogDensity: 0.0045,
      auroraEnabled: false,
      smokeEnabled: false
    }
  },
  {
    id: 'night-dark',
    label: 'Noite escura',
    patch: {
      dayState: 'night',
      weather: 'clear',
      deepNight: false,
      fillLight: 0.35,
      iblStrength: 0.45,
      exposure: 0.85,
      skyColor: '#0a1020',
      ambientTone: '#6a7aaa',
      ambientIntensity: 0.28,
      sunIntensity: 0.25,
      nightDarkness: 0.78,
      moonIntensity: 0.28,
      moonColor: '#9aacd8',
      fogEnabled: true,
      fogColor: '#121820',
      fogDensity: 0.006,
      auroraEnabled: false,
      smokeEnabled: false
    }
  },
  {
    id: 'night-deep',
    label: 'Noite profunda',
    patch: {
      dayState: 'night',
      weather: 'clear',
      deepNight: true,
      nightDarkness: 1,
      moonIntensity: 0,
      ambientIntensity: 0,
      sunIntensity: 0,
      fillLight: 0,
      iblStrength: 0,
      exposure: 0.55,
      skyColor: '#020408',
      ambientTone: '#1a2030',
      moonColor: '#6a7aaa',
      fogEnabled: true,
      fogColor: '#05070c',
      fogDensity: 0.01,
      auroraEnabled: false,
      smokeEnabled: true,
      smokeIntensity: 0.4,
      smokeColor: '#8890a0',
      godRaySky: 0.2
    }
  }
]

function pct(value) {
  return `${Math.round((value || 0) * 100)}%`
}

function Field({ label, children }) {
  return (
    <div className="editor-field atm-field">
      {label && <label>{label}</label>}
      {children}
    </div>
  )
}

function ColorRow({ id, label, value, onChange }) {
  return (
    <div className="editor-field editor-field--row atm-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

function newLight(type) {
  const id = createId()
  const height = type === 'directional' ? 14 : 4.5
  const { position, target } = poseFromCamera(height)
  return {
    id,
    type,
    name:
      type === 'spot' ? 'Foco' : type === 'point' ? 'Ponto' : 'Direcional',
    color: type === 'directional' ? '#c8d6ff' : '#ffc080',
    intensity: type === 'directional' ? 1.4 : 55,
    position,
    target,
    distance: type === 'spot' ? 36 : 26,
    angle: 0.48,
    penumbra: 0.45,
    castShadow: false
  }
}

/**
 * Conteúdo compacto do painel de clima (sem rail).
 */
export function AtmospherePanel() {
  const [tab, setTab] = useState('clima')
  const raw = useGameStore((state) => state.currentRoom?.map?.atmosphere)
  const setRoomAtmosphere = useGameStore((state) => state.setRoomAtmosphere)
  const selectLight = useGameStore((state) => state.selectLight)
  const selectedLightId = useGameStore((state) => state.ui?.selectedLightId)
  const playAtmosphereCue = useGameStore((state) => state.playAtmosphereCue)
  const setFogOfWar = useGameStore((state) => state.setFogOfWar)
  const fogOfWar = useGameStore((state) => state.currentRoom?.settings?.fogOfWar)
  const atmosphere = {
    ...DEFAULT_ATMOSPHERE,
    ...(raw || {}),
    post: { ...DEFAULT_POST, ...(raw?.post || {}) }
  }
  const lights = Array.isArray(atmosphere.lights) ? atmosphere.lights : []

  const set = (partial) => setRoomAtmosphere({ ...partial, skyPreset: null })
  const setPost = (partial) =>
    set({ post: { ...DEFAULT_POST, ...(atmosphere.post || {}), ...partial } })

  const applySkyPreset = (preset) => {
    setRoomAtmosphere({
      ...preset.patch,
      skyPreset: preset.id,
      presetTick: Date.now()
    })
  }

  const broadcastCue = () => {
    playAtmosphereCue?.(
      {
        dayState: atmosphere.dayState,
        weather: atmosphere.weather,
        ambientIntensity: atmosphere.ambientIntensity,
        sunIntensity: atmosphere.sunIntensity,
        fogEnabled: atmosphere.fogEnabled,
        fogDensity: atmosphere.fogDensity,
        fogColor: atmosphere.fogColor,
        skyColor: atmosphere.skyColor
      },
      'cue'
    )
  }

  const updateLight = (id, patch) => {
    set({
      lights: lights.map((light) =>
        light.id === id ? { ...light, ...patch } : light
      )
    })
  }

  const updateLightPos = (id, axis, value) => {
    const light = lights.find((l) => l.id === id)
    if (!light) return
    const position = { ...(light.position || { x: 0, y: 0, z: 0 }), [axis]: Number(value) }
    const next = { position }
    if (light.type === 'spot') {
      next.target = {
        x: position.x,
        y: 0.05,
        z: position.z
      }
    }
    updateLight(id, next)
  }

  const updateLightTarget = (id, axis, value) => {
    const light = lights.find((l) => l.id === id)
    if (!light) return
    const target = { ...(light.target || { x: 0, y: 0, z: 0 }), [axis]: Number(value) }
    updateLight(id, { target })
  }

  const addLight = (type) => {
    if (lights.length >= MAX_LIGHTS) return
    const light = newLight(type)
    set({ lights: [...lights, light] })
    selectLight(light.id)
  }

  const placeLightHere = (id) => {
    const light = lights.find((l) => l.id === id)
    if (!light) return
    const height = Number(light.position?.y) || (light.type === 'directional' ? 14 : 4.5)
    const { position, target } = poseFromCamera(height)
    updateLight(id, {
      position,
      target: light.type === 'spot' ? target : light.target
    })
    selectLight(id)
  }

  const removeLight = (id) => {
    set({ lights: lights.filter((light) => light.id !== id) })
    if (selectedLightId === id) selectLight(null)
  }


  const showRainSliders = atmosphere.weather === 'rain' || atmosphere.weather === 'storm'
  const showSnowSlider = atmosphere.weather === 'snow'
  const showLightning = atmosphere.weather === 'storm' || atmosphere.weather === 'rain'
  const isNight = atmosphere.dayState === 'night'

  return (
    <div className="atm-panel-body atm-panel-body--compact">
      <div className="atm-subtabs">
        {SUB_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`atm-subtab${tab === item.id ? ' is-active' : ''}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="atm-cue-bar">
        <button type="button" className="sidebar-btn sidebar-btn--ghost" onClick={broadcastCue}>
          Enviar cue à sala
        </button>
        <label className="atm-fow-toggle">
          <input
            type="checkbox"
            checked={Boolean(fogOfWar)}
            onChange={(e) => setFogOfWar?.(e.target.checked)}
          />
          Fog of war
        </label>
      </div>

      {tab === 'clima' && (
        <>
          <Field label="Estado do dia">
            <select
              value={atmosphere.dayState}
              onChange={(e) =>
                set({
                  dayState: e.target.value,
                  deepNight: e.target.value === 'night' ? atmosphere.deepNight : false
                })
              }
            >
              {DAY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </Field>

          <div className="atm-section-label">Tempo</div>
          <div className="atm-chip-row">
            {WEATHER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`atm-chip ${atmosphere.weather === opt.value ? 'atm-chip--active' : ''}`}
                onClick={() => set({ weather: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {showRainSliders && (
            <>
              <Field label={`Chuva: ${pct(atmosphere.rainIntensity)}`}>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={atmosphere.rainIntensity}
                  onChange={(e) => set({ rainIntensity: Number(e.target.value) })}
                />
              </Field>
              <ColorRow
                id="atm-storm"
                label="Cor tempestade"
                value={atmosphere.stormColor}
                onChange={(v) => set({ stormColor: v })}
              />
            </>
          )}

          {showSnowSlider && (
            <Field label={`Neve: ${pct(atmosphere.snowIntensity)}`}>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={atmosphere.snowIntensity}
                onChange={(e) => set({ snowIntensity: Number(e.target.value) })}
              />
            </Field>
          )}

          {showLightning && (
            <>
              <div className="editor-field editor-field--row atm-field">
                <label htmlFor="atm-lightning">
                  <input
                    id="atm-lightning"
                    type="checkbox"
                    checked={atmosphere.lightningEnabled}
                    onChange={(e) => set({ lightningEnabled: e.target.checked })}
                  />
                  {' '}Raios
                </label>
              </div>
              {atmosphere.lightningEnabled && (
                <Field label={`Força: ${pct(atmosphere.lightningIntensity)}`}>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.01"
                    value={atmosphere.lightningIntensity}
                    onChange={(e) => set({ lightningIntensity: Number(e.target.value) })}
                  />
                </Field>
              )}
            </>
          )}
        </>
      )}

      {tab === 'luz' && (
        <>
          <ColorRow
            id="atm-tone"
            label="Tom ambiente"
            value={atmosphere.ambientTone}
            onChange={(v) => set({ ambientTone: v })}
          />
          <Field label={`Ambiente: ${atmosphere.ambientIntensity.toFixed(2)}`}>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.01"
              value={atmosphere.ambientIntensity}
              onChange={(e) => set({ ambientIntensity: Number(e.target.value) })}
            />
          </Field>
          <ColorRow
            id="atm-sun-color"
            label="Cor do sol"
            value={atmosphere.sunColor || '#fff6d6'}
            onChange={(v) => set({ sunColor: v })}
          />
          <Field label={`Sol: ${atmosphere.sunIntensity.toFixed(2)}`}>
            <input
              type="range"
              min="0"
              max="2.5"
              step="0.01"
              value={atmosphere.sunIntensity}
              onChange={(e) => set({ sunIntensity: Number(e.target.value) })}
            />
          </Field>
          <Field label={`Fill / vazamento: ${pct(atmosphere.fillLight ?? 1)}`}>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={atmosphere.fillLight ?? 1}
              onChange={(e) => set({ fillLight: Number(e.target.value) })}
            />
          </Field>
          <Field label={`IBL: ${(atmosphere.iblStrength ?? 1).toFixed(2)}`}>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.01"
              value={atmosphere.iblStrength ?? 1}
              onChange={(e) => set({ iblStrength: Number(e.target.value) })}
            />
          </Field>
          <Field label={`Exposição: ${(atmosphere.exposure ?? 1).toFixed(2)}`}>
            <input
              type="range"
              min="0.25"
              max="1.5"
              step="0.01"
              value={atmosphere.exposure ?? 1}
              onChange={(e) => set({ exposure: Number(e.target.value) })}
            />
          </Field>

          <p className="sidebar-hint" style={{ margin: '8px 0 0' }}>
            Controles de noite (Estado = Noite)
          </p>
          <div className="editor-field editor-field--row atm-field">
            <label htmlFor="atm-deep-night">
              <input
                id="atm-deep-night"
                type="checkbox"
                checked={Boolean(atmosphere.deepNight)}
                disabled={!isNight}
                onChange={(e) => set({ deepNight: e.target.checked })}
              />
              {' '}Noite profunda (quase preto)
            </label>
          </div>
          <Field
            label={`Escuridão noturna: ${pct(atmosphere.nightDarkness ?? 0.35)}`}
          >
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={atmosphere.nightDarkness ?? 0.35}
              onChange={(e) => set({ nightDarkness: Number(e.target.value) })}
            />
          </Field>
          <ColorRow
            id="atm-moon-color"
            label="Cor da lua"
            value={atmosphere.moonColor || '#b4c4ff'}
            onChange={(v) => set({ moonColor: v })}
          />
          <Field label={`Lua: ${(atmosphere.moonIntensity ?? 0.55).toFixed(2)}`}>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.01"
              value={atmosphere.moonIntensity ?? 0.55}
              onChange={(e) => set({ moonIntensity: Number(e.target.value) })}
            />
          </Field>
        </>
      )}

      {tab === 'focos' && (
        <>
          <p className="sidebar-hint">
            Até {MAX_LIGHTS} focos. Novos nascem na frente da câmera — arraste o marcador no
            mapa (modo editor).
          </p>
          <div className="atm-chip-row">
            <button
              type="button"
              className="atm-chip"
              disabled={lights.length >= MAX_LIGHTS}
              onClick={() => addLight('spot')}
            >
              + Spot
            </button>
            <button
              type="button"
              className="atm-chip"
              disabled={lights.length >= MAX_LIGHTS}
              onClick={() => addLight('point')}
            >
              + Ponto
            </button>
            <button
              type="button"
              className="atm-chip"
              disabled={lights.length >= MAX_LIGHTS}
              onClick={() => addLight('directional')}
            >
              + Direcional
            </button>
          </div>

          {lights.length === 0 ? (
            <p className="sidebar-empty">Nenhum foco ainda.</p>
          ) : (
            <ul className="room-props-list" style={{ marginTop: 8 }}>
              {lights.map((light, index) => (
                <li
                  key={light.id}
                  className={`room-props-item${selectedLightId === light.id ? ' is-selected' : ''}`}
                  style={{ flexWrap: 'wrap' }}
                >
                  <div style={{ width: '100%', marginBottom: 6 }}>
                    <button
                      type="button"
                      className="room-props-select"
                      style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer' }}
                      onClick={() => selectLight(light.id)}
                    >
                      <strong>
                        {light.name || 'Luz'} ({light.type})
                      </strong>
                    </button>
                    <button
                      type="button"
                      className="sidebar-btn sidebar-btn--outline"
                      style={{ float: 'right', padding: '2px 8px', marginLeft: 4 }}
                      title="Colocar na frente da câmera"
                      onClick={() => placeLightHere(light.id)}
                    >
                      Aqui
                    </button>
                    <button
                      type="button"
                      className="sidebar-btn sidebar-btn--danger"
                      style={{ float: 'right', padding: '2px 8px' }}
                      onClick={() => removeLight(light.id)}
                    >
                      ✕
                    </button>
                  </div>
                  <ColorRow
                    id={`light-color-${light.id}`}
                    label="Cor"
                    value={light.color || '#ffc080'}
                    onChange={(v) => updateLight(light.id, { color: v })}
                  />
                  <Field label={`Intensidade: ${Number(light.intensity || 0).toFixed(1)}`}>
                    <input
                      type="range"
                      min="0"
                      max={light.type === 'directional' ? 8 : 150}
                      step={light.type === 'directional' ? 0.05 : 1}
                      value={light.intensity ?? 1}
                      onChange={(e) =>
                        updateLight(light.id, { intensity: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <div className="editor-field editor-field--xyz">
                    <label>Posição</label>
                    <div className="editor-xyz-row">
                      {['x', 'y', 'z'].map((axis) => (
                        <label key={axis} className="editor-xyz-cell">
                          <span>{axis.toUpperCase()}</span>
                          <input
                            type="number"
                            step="0.5"
                            value={Number((light.position?.[axis] ?? 0).toFixed?.(2) ?? light.position?.[axis] ?? 0)}
                            onChange={(e) => updateLightPos(light.id, axis, e.target.value)}
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                  {light.type === 'spot' && (
                    <div className="editor-field editor-field--xyz">
                      <label>Alvo</label>
                      <div className="editor-xyz-row">
                        {['x', 'y', 'z'].map((axis) => (
                          <label key={axis} className="editor-xyz-cell">
                            <span>{axis.toUpperCase()}</span>
                            <input
                              type="number"
                              step="0.5"
                              value={Number((light.target?.[axis] ?? 0).toFixed?.(2) ?? light.target?.[axis] ?? 0)}
                              onChange={(e) =>
                                updateLightTarget(light.id, axis, e.target.value)
                              }
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                  {(light.type === 'spot' || light.type === 'point') && (
                    <Field label={`Alcance: ${Number(light.distance || 22).toFixed(0)}`}>
                      <input
                        type="range"
                        min="4"
                        max="80"
                        step="1"
                        value={light.distance ?? 22}
                        onChange={(e) =>
                          updateLight(light.id, { distance: Number(e.target.value) })
                        }
                      />
                    </Field>
                  )}
                  {light.type === 'spot' && (
                    <>
                      <Field label={`Ângulo: ${Number(light.angle || 0.45).toFixed(2)}`}>
                        <input
                          type="range"
                          min="0.08"
                          max="1.2"
                          step="0.01"
                          value={light.angle ?? 0.45}
                          onChange={(e) =>
                            updateLight(light.id, { angle: Number(e.target.value) })
                          }
                        />
                      </Field>
                      <Field label={`Penumbra: ${pct(light.penumbra ?? 0.45)}`}>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={light.penumbra ?? 0.45}
                          onChange={(e) =>
                            updateLight(light.id, { penumbra: Number(e.target.value) })
                          }
                        />
                      </Field>
                    </>
                  )}
                  {index < lights.length - 1 && (
                    <hr style={{ width: '100%', opacity: 0.2, margin: '8px 0' }} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {tab === 'ceu' && (
        <>
          <div className="atm-chip-row">
            {SKY_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`atm-chip ${atmosphere.skyPreset === preset.id ? 'atm-chip--active' : ''}`}
                onClick={() => applySkyPreset(preset)}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <Field label="Estado do dia">
            <select
              value={atmosphere.dayState}
              onChange={(e) => set({ dayState: e.target.value })}
            >
              {DAY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </Field>
          <ColorRow
            id="atm-sky"
            label="Cor do céu"
            value={atmosphere.skyColor}
            onChange={(v) => set({ skyColor: v })}
          />
          <Field label={`Raios no céu: ${pct(atmosphere.godRaySky ?? 0.35)}`}>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={atmosphere.godRaySky ?? 0.35}
              onChange={(e) => set({ godRaySky: Number(e.target.value) })}
            />
          </Field>
        </>
      )}

      {tab === 'nevoa' && (
        <>
          <div className="editor-field editor-field--row atm-field">
            <label htmlFor="atm-fog-enabled">
              <input
                id="atm-fog-enabled"
                type="checkbox"
                checked={atmosphere.fogEnabled}
                onChange={(e) => set({ fogEnabled: e.target.checked })}
              />
              {' '}Névoa ativa
            </label>
          </div>
          {atmosphere.fogEnabled && (
            <>
              <Field label={`Densidade: ${atmosphere.fogDensity.toFixed(3)}`}>
                <input
                  type="range"
                  min="0"
                  max="0.08"
                  step="0.001"
                  value={atmosphere.fogDensity}
                  onChange={(e) => set({ fogDensity: Number(e.target.value) })}
                />
              </Field>
              <ColorRow
                id="atm-fog-color"
                label="Cor"
                value={atmosphere.fogColor}
                onChange={(v) => set({ fogColor: v })}
              />
            </>
          )}
        </>
      )}

      {tab === 'pos' && (
        <>
          <div className="editor-field editor-field--row atm-field">
            <label htmlFor="atm-post-enabled">
              <input
                id="atm-post-enabled"
                type="checkbox"
                checked={atmosphere.post?.enabled !== false}
                onChange={(e) => setPost({ enabled: e.target.checked })}
              />
              {' '}Pós-processamento
            </label>
          </div>
          <p className="sidebar-hint" style={{ margin: '0 0 8px' }}>
            Bloom alto pode estourar em materiais claros — deixe baixo.
          </p>
          <Field label={`Bloom: ${pct(atmosphere.post?.bloom ?? 0.08)}`}>
            <input
              type="range"
              min="0"
              max="1.2"
              step="0.01"
              value={atmosphere.post?.bloom ?? 0.08}
              onChange={(e) => setPost({ bloom: Number(e.target.value) })}
            />
          </Field>
          <Field label={`Vinheta: ${pct(atmosphere.post?.vignette ?? 0.18)}`}>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={atmosphere.post?.vignette ?? 0.18}
              onChange={(e) => setPost({ vignette: Number(e.target.value) })}
            />
          </Field>
          <Field
            label={`Aberração: ${((atmosphere.post?.chromaticAberration ?? 0.0004) * 1000).toFixed(1)}`}
          >
            <input
              type="range"
              min="0"
              max="0.008"
              step="0.0001"
              value={atmosphere.post?.chromaticAberration ?? 0.0004}
              onChange={(e) =>
                setPost({ chromaticAberration: Number(e.target.value) })
              }
            />
          </Field>
          <Field label={`Saturação: ${(atmosphere.post?.saturation ?? 0).toFixed(2)}`}>
            <input
              type="range"
              min="-0.5"
              max="0.5"
              step="0.01"
              value={atmosphere.post?.saturation ?? 0}
              onChange={(e) => setPost({ saturation: Number(e.target.value) })}
            />
          </Field>
          <Field label={`Contraste: ${(atmosphere.post?.contrast ?? 0).toFixed(2)}`}>
            <input
              type="range"
              min="-0.4"
              max="0.4"
              step="0.01"
              value={atmosphere.post?.contrast ?? 0}
              onChange={(e) => setPost({ contrast: Number(e.target.value) })}
            />
          </Field>
          <button
            type="button"
            className="atm-reset"
            onClick={() => setPost({ ...DEFAULT_POST })}
          >
            Reset pós
          </button>
        </>
      )}

      {tab === 'efeitos' && (
        <>
          <div className="editor-field editor-field--row atm-field">
            <label htmlFor="atm-smoke-enabled">
              <input
                id="atm-smoke-enabled"
                type="checkbox"
                checked={Boolean(atmosphere.smokeEnabled)}
                onChange={(e) => set({ smokeEnabled: e.target.checked })}
              />
              {' '}Fumaça (volume nos focos)
            </label>
          </div>
          {atmosphere.smokeEnabled && (
            <>
              <Field label={`Fumaça: ${pct(atmosphere.smokeIntensity ?? 0.45)}`}>
                <input
                  type="range"
                  min="0.05"
                  max="1"
                  step="0.01"
                  value={atmosphere.smokeIntensity ?? 0.45}
                  onChange={(e) => set({ smokeIntensity: Number(e.target.value) })}
                />
              </Field>
              <ColorRow
                id="atm-smoke-color"
                label="Cor da fumaça"
                value={atmosphere.smokeColor || '#a8b0bc'}
                onChange={(v) => set({ smokeColor: v })}
              />
            </>
          )}

          <div className="editor-field editor-field--row atm-field">
            <label htmlFor="atm-aurora-enabled">
              <input
                id="atm-aurora-enabled"
                type="checkbox"
                checked={atmosphere.auroraEnabled}
                onChange={(e) => set({ auroraEnabled: e.target.checked })}
              />
              {' '}Aurora
            </label>
          </div>
          {atmosphere.auroraEnabled && (
            <>
              <Field label={`Intensidade: ${pct(atmosphere.auroraIntensity / 1.5)}`}>
                <input
                  type="range"
                  min="0.1"
                  max="1.5"
                  step="0.01"
                  value={atmosphere.auroraIntensity}
                  onChange={(e) => set({ auroraIntensity: Number(e.target.value) })}
                />
              </Field>
              <ColorRow
                id="atm-aurora-a"
                label="Cor A"
                value={atmosphere.auroraColorA}
                onChange={(v) => set({ auroraColorA: v })}
              />
              <ColorRow
                id="atm-aurora-b"
                label="Cor B"
                value={atmosphere.auroraColorB}
                onChange={(v) => set({ auroraColorB: v })}
              />
            </>
          )}
          <button
            type="button"
            className="atm-reset"
            onClick={() => set({ ...DEFAULT_ATMOSPHERE })}
          >
            Reset atmosfera
          </button>
        </>
      )}
    </div>
  )
}

export default AtmospherePanel
