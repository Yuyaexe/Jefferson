import React, { useEffect } from 'react'
import { useGameStore } from '../stores/gameStore'

/**
 * Fundo escurecido + clique fora pra fechar.
 * O papel 3D carrega a ficha; aqui só o ambient dim.
 */
export function InteractionOverlay() {
  const active = useGameStore((state) => state.ui?.activeInteraction)
  const closeInteraction = useGameStore((state) => state.closeInteraction)
  const clearInteraction = useGameStore((state) => state.clearInteraction)
  const setInteractionPage = useGameStore((state) => state.setInteractionPage)

  useEffect(() => {
    if (!active) return undefined
    const onKey = (event) => {
      if (event.code === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        if (active.phase === 'closing') clearInteraction()
        else closeInteraction()
        return
      }
      if (event.code === 'ArrowLeft') {
        event.preventDefault()
        setInteractionPage((active.pageIndex || 0) - 1)
      }
      if (event.code === 'ArrowRight') {
        event.preventDefault()
        setInteractionPage((active.pageIndex || 0) + 1)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [active, closeInteraction, clearInteraction, setInteractionPage])

  if (!active || active.type !== 'document') return null

  const phase = active.phase || 'open'
  const dim = phase === 'open' || phase === 'rising'

  return (
    <div
      className={`interaction-overlay interaction-overlay--${phase}${dim ? ' is-dim' : ''}`}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (phase === 'closing') clearInteraction()
        else closeInteraction()
      }}
    />
  )
}

export default InteractionOverlay
