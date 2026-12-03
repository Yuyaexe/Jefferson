import React, { useEffect, useState } from 'react'
import { Map3D } from '../components/Map3D'
import { InvitePanel } from '../components/PlayerList'
import { useGameStore } from '../stores/gameStore'

export function GameView() {
  const [playerName, setPlayerName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  
  const currentPlayer = useGameStore(state => state.currentPlayer)
  const currentRoom = useGameStore(state => state.currentRoom)
  const connect = useGameStore(state => state.connect)
  const joinRoom = useGameStore(state => state.joinRoom)
  const hydratePersistedAssets = useGameStore(state => state.hydratePersistedAssets)
  const isMaster = currentPlayer?.isMaster || false
  const isConnected = useGameStore(state => state.connection?.isConnected)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        await hydratePersistedAssets()
      } catch {
        if (!cancelled) {
          // Silencioso: cena antiga sem assetId ainda pede reimport
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [hydratePersistedAssets])

  const handleNewGame = async () => {
    if (!playerName.trim()) return
    await connect(null, playerName.trim(), { isMaster: true })
    const player = useGameStore.getState().currentPlayer
    useGameStore.getState().createRoom({
      name: `Sala de ${playerName.trim()}`,
      master: player?.id,
      isPublic: false
    })
  }

  const handleJoinGame = async () => {
    if (!playerName.trim()) return
    if (!joinCode.trim()) {
      alert('Informe o código de convite.')
      return
    }
    await connect(null, playerName.trim(), { isMaster: false })
    const room = joinRoom(joinCode.trim().toUpperCase())
    if (!room) {
      alert('Código de convite inválido!')
    }
  }

  if (!currentPlayer) {
    return (
      <div className="game-start">
        <h1>RPG Maestro 3D</h1>
        <div className="player-setup">
          <input
            type="text"
            placeholder="Seu nome"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
          />
          <input
            type="text"
            placeholder="Código de convite (para entrar)"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          />
          <div className="buttons">
            <button onClick={handleNewGame}>Nova partida</button>
            <button onClick={handleJoinGame}>Entrar</button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="game-view">
      <header className="game-header">
        <h2 className="game-title">{currentRoom?.name || 'Sala'}</h2>
        {isMaster && <InvitePanel />}
        <div className="status">
          {isConnected ? 'Conectado' : 'Desconectado'}
        </div>
      </header>

      <main className="game-main">
        <div className="map-wrapper">
          <Map3D />
        </div>
      </main>
    </div>
  )
}

export default GameView
