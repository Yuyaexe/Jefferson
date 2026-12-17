import React, { useMemo } from 'react'
import { useGameStore } from '../stores/gameStore'

/**
 * Máscara simples de fog of war: escurece a tela do jogador
 * quando longe do próprio token (ou do centro se não houver token).
 * Mestre/spectator não sofrem a máscara.
 */
export function FogOfWar() {
  const enabled = useGameStore((s) => s.currentRoom?.settings?.fogOfWar)
  const viewRole = useGameStore((s) => s.ui?.viewRole)
  const currentPlayer = useGameStore((s) => s.currentPlayer)
  const objects = useGameStore((s) => s.objects)
  const directorPose = useGameStore((s) => s.ui?.directorPose)

  const opacity = useMemo(() => {
    if (!enabled || viewRole === 'master' || viewRole === 'spectator') return 0
    const myToken =
      (objects || []).find(
        (o) =>
          o.type === 'token' &&
          (o.properties?.ownerId === currentPlayer?.id ||
            o.properties?.playerId === currentPlayer?.id ||
            o.properties?.sheetOwner === currentPlayer?.id)
      ) || null

    const cam = directorPose || currentPlayer?.position || { x: 0, z: 0 }
    const anchor = myToken?.position || cam
    // Sem token vinculado: névoa leve constante
    if (!myToken) return 0.35
    const dx = (cam.x || 0) - (anchor.x || 0)
    const dz = (cam.z || 0) - (anchor.z || 0)
    const dist = Math.sqrt(dx * dx + dz * dz)
    // Fora do raio ~12u a névoa aumenta
    return Math.min(0.72, Math.max(0, (dist - 8) / 20))
  }, [enabled, viewRole, currentPlayer, objects, directorPose])

  if (!enabled || opacity <= 0.02) return null

  return (
    <div
      className="fog-of-war"
      style={{ opacity }}
      aria-hidden="true"
    />
  )
}

export default FogOfWar
