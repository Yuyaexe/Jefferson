import React, { useMemo } from 'react'
import {
  EffectComposer,
  Bloom,
  Vignette,
  ChromaticAberration,
  HueSaturation,
  BrightnessContrast
} from '@react-three/postprocessing'
import { HalfFloatType, Vector2 } from 'three'
import { DEFAULT_POST } from '../stores/gameStore'

/**
 * Pós-processamento estável: não remonta o composer quando o objeto `post`
 * muda de referência (só quando os valores mudam). Bloom conservador para
 * evitar a tela estourar branca em mapas claros.
 */
export function ScenePostFX({ post }) {
  const enabled = post?.enabled !== false
  const bloom = Math.max(
    0,
    Math.min(1.2, Number(post?.bloom ?? DEFAULT_POST.bloom) || 0)
  )
  const vignette = Math.max(
    0,
    Math.min(1, Number(post?.vignette ?? DEFAULT_POST.vignette) || 0)
  )
  const chroma = Math.max(
    0,
    Math.min(
      0.02,
      Number(post?.chromaticAberration ?? DEFAULT_POST.chromaticAberration) || 0
    )
  )
  const saturation = Math.max(
    -1,
    Math.min(1, Number(post?.saturation ?? DEFAULT_POST.saturation) || 0)
  )
  const contrast = Math.max(
    -1,
    Math.min(1, Number(post?.contrast ?? DEFAULT_POST.contrast) || 0)
  )

  const offset = useMemo(() => new Vector2(chroma, chroma), [chroma])

  if (!enabled) return null

  return (
    <EffectComposer
      multisampling={0}
      disableNormalPass
      frameBufferType={HalfFloatType}
      autoClear={false}
    >
      <Bloom
        intensity={bloom}
        luminanceThreshold={0.9}
        luminanceSmoothing={0.4}
        mipmapBlur={false}
      />
      <Vignette offset={0.25} darkness={vignette} />
      <ChromaticAberration offset={offset} radialModulation={false} />
      <HueSaturation saturation={saturation} />
      <BrightnessContrast contrast={contrast} />
    </EffectComposer>
  )
}

export default ScenePostFX
