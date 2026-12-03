import React, { useState } from 'react'
import { useGameStore, DEFAULT_ATMOSPHERE } from '../stores/gameStore'

const SUB_TABS = [
  { id: 'clima', label: 'Clima' },
  { id: 'luz', label: 'Luz' },
  { id: 'ceu', label: 'Céu' },
  { id: 'nevoa', label: 'Névoa' },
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

const SKY_PRESETS = [
  {
    id: 'blue',
    label: 'Céu azul',
    patch: {
      dayState: 'day',
      weather: 'clear',
      skyColor: '#4d9be8',
      ambientTone: '#c8d6ff',
      ambientIntensity: 0.45,
      sunIntensity: 1.15,
      fogEnabled: true,
      fogColor: '#9bb7d4',
      fogDensity: 0.01,
      auroraEnabled: false
    }
  },
  {
    id: 'sunset',
    label: 'Pôr do sol',
    patch: {
      dayState: 'dusk',
      weather: 'clear',
      skyColor: '#f0a878',
      ambientTone: '#ffd2b0',
      ambientIntensity: 0.4,
      sunIntensity: 1.1,
      fogEnabled: true,
      fogColor: '#a88870',
      fogDensity: 0.01,
      auroraEnabled: false
    }
  },
  {
    id: 'night',
    label: 'Noite',
    patch: {
      dayState: 'night',
      weather: 'clear',
      skyColor: '#182448',
      ambientTone: '#9aacd8',
      ambientIntensity: 0.42,
      sunIntensity: 0.45,
      nightDarkness: 0.35,
      moonIntensity: 0.55,
      fogEnabled: true,
      fogColor: '#243048',
      fogDensity: 0.0045,
      auroraEnabled: false
    }
  },
  {
    id: 'night-dark',
    label: 'Noite escura',
    patch: {
      dayState: 'night',
      weather: 'clear',
      skyColor: '#0a1020',
      ambientTone: '#6a7aaa',
      ambientIntensity: 0.28,
      sunIntensity: 0.25,
      nightDarkness: 0.78,
      moonIntensity: 0.28,
      fogEnabled: true,
      fogColor: '#121820',
      fogDensity: 0.006,
      auroraEnabled: false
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

/**
 * Conteúdo compacto do painel de clima (sem rail).
 */
export function AtmospherePanel() {
  const [tab, setTab] = useState('clima')
  const raw = useGameStore((state) => state.currentRoom?.map?.atmosphere)
  const setRoomAtmosphere = useGameStore((state) => state.setRoomAtmosphere)
  const atmosphere = { ...DEFAULT_ATMOSPHERE, ...(raw || {}) }

  const set = (partial) => setRoomAtmosphere({ ...partial, skyPreset: null })

  const applySkyPreset = (preset) => {
    setRoomAtmosphere({
      ...preset.patch,
      skyPreset: preset.id,
      presetTick: Date.now()
    })
  }

  const showRainSliders = atmosphere.weather === 'rain' || atmosphere.weather === 'storm'
  const showSnowSlider = atmosphere.weather === 'snow'
  const showLightning = atmosphere.weather === 'storm' || atmosphere.weather === 'rain'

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

      {tab === 'clima' && (
        <>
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
            label="Tom"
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
          <p className="sidebar-hint" style={{ margin: '4px 0 0' }}>
            Controles de noite (só pesam com Estado = Noite)
          </p>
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

      {tab === 'efeitos' && (
        <>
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
