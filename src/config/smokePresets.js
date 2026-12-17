/**
 * Presets de fumaça colocável (FX local no mapa).
 * blending: 'normal' | 'additive'
 */
export const SMOKE_PRESETS = [
  {
    id: 'cinza',
    label: 'Cinza',
    color: '#7a848f',
    intensity: 0.55,
    size: 1,
    blending: 'normal',
    opacity: 0.42,
    rise: 0.85,
    particleSize: 1.15
  },
  {
    id: 'preta',
    label: 'Preta',
    color: '#2a2e33',
    intensity: 0.72,
    size: 1.15,
    blending: 'normal',
    opacity: 0.55,
    rise: 0.55,
    particleSize: 1.35
  },
  {
    id: 'nevoa',
    label: 'Névoa',
    color: '#c5d0dc',
    intensity: 0.4,
    size: 1.8,
    blending: 'normal',
    opacity: 0.28,
    rise: 0.25,
    particleSize: 1.8
  },
  {
    id: 'toxica',
    label: 'Tóxica',
    color: '#5cbf6a',
    intensity: 0.55,
    size: 1,
    blending: 'normal',
    opacity: 0.4,
    rise: 0.7,
    particleSize: 1.2
  },
  {
    id: 'magica',
    label: 'Mágica',
    color: '#9b6dff',
    intensity: 0.6,
    size: 1,
    blending: 'additive',
    opacity: 0.45,
    rise: 0.9,
    particleSize: 1.1
  },
  {
    id: 'fogo',
    label: 'Fogo',
    color: '#ff8a3d',
    intensity: 0.65,
    size: 0.9,
    blending: 'additive',
    opacity: 0.5,
    rise: 1.15,
    particleSize: 1.0
  }
]

export const DEFAULT_SMOKE_TYPE = 'cinza'

/**
 * @param {string|null|undefined} id
 * @returns {(typeof SMOKE_PRESETS)[number]}
 */
export function getSmokePreset(id) {
  const found = SMOKE_PRESETS.find((p) => p.id === id)
  return found || SMOKE_PRESETS.find((p) => p.id === DEFAULT_SMOKE_TYPE) || SMOKE_PRESETS[0]
}
