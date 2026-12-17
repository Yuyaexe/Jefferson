import React, { useMemo } from 'react'
import { loadLibrary, sheetLabel } from '../data/ordemParanormalSheet'
import { useGameStore } from '../stores/gameStore'

/**
 * HUD leve do jogador: vitals da ficha ativa + atalhos.
 */
export function PlayerHud({ onOpenSheet, onOpenCombat }) {
  const viewRole = useGameStore((s) => s.ui?.viewRole)
  const currentPlayer = useGameStore((s) => s.currentPlayer)
  const fogOfWar = useGameStore((s) => s.currentRoom?.settings?.fogOfWar)

  const active = useMemo(() => {
    try {
      const lib = loadLibrary()
      const sheet = lib.sheets?.find((s) => s.id === lib.activeId) || lib.sheets?.[0]
      return sheet || null
    } catch {
      return null
    }
  }, [currentPlayer?.id])

  if (viewRole === 'spectator') return null

  const vida = active?.vitals?.vida
  const san = active?.vitals?.sanidade
  const pe = active?.vitals?.esforco

  return (
    <div className="player-hud">
      <div className="player-hud__identity">
        <strong>{active ? sheetLabel(active) : currentPlayer?.name || 'Jogador'}</strong>
        {fogOfWar ? <span className="player-hud__fog">FoW</span> : null}
      </div>
      {active && (
        <div className="player-hud__vitals">
          <span className="player-hud__pv">
            PV {vida?.current ?? 0}/{vida?.max ?? 0}
          </span>
          <span className="player-hud__san">
            SAN {san?.current ?? 0}/{san?.max ?? 0}
          </span>
          <span className="player-hud__pe">
            PE {pe?.current ?? 0}/{pe?.max ?? 0}
          </span>
        </div>
      )}
      <div className="player-hud__actions">
        <button type="button" onClick={() => onOpenSheet?.(active?.id || null)}>
          Ficha
        </button>
        <button type="button" onClick={() => onOpenCombat?.()}>
          Combate
        </button>
      </div>
    </div>
  )
}

export default PlayerHud
