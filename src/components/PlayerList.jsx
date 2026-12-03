import React, { useEffect, useRef, useState } from 'react'
import { PLAYER_COLORS } from '../config/game'
import { useGameStore } from '../stores/gameStore'
import { multiplayerService } from '../services/multiplayerService'

const COLOR_OPTIONS = Object.values(PLAYER_COLORS)

/**
 * Lista de jogadores conectados
 */
export function PlayerList({ embedded = false } = {}) {
  const players = useGameStore((state) => state.players)
  const currentPlayer = useGameStore((state) => state.currentPlayer)
  const removePlayer = useGameStore((state) => state.removePlayer)
  const setPlayerColor = useGameStore((state) => state.setPlayerColor)
  const [openPickerFor, setOpenPickerFor] = useState(null)
  const listRef = useRef(null)

  const handleDisconnect = (playerId) => {
    multiplayerService.disconnectPlayer(playerId)
    removePlayer(playerId)
  }

  const canEditColor = (playerId) =>
    currentPlayer?.id === playerId || Boolean(currentPlayer?.isMaster)

  useEffect(() => {
    if (!openPickerFor) return undefined
    const onPointerDown = (event) => {
      if (!listRef.current?.contains(event.target)) {
        setOpenPickerFor(null)
      }
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpenPickerFor(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [openPickerFor])

  const playerArray = Object.values(players || {})

  return (
    <section
      ref={listRef}
      className={`sidebar-section player-list-container${embedded ? ' player-list-container--embedded' : ''}`}
    >
      {!embedded ? (
        <div className="sidebar-section-header">
          <h3 className="sidebar-section-title">Jogadores</h3>
          <span className="sidebar-badge">{playerArray.length}</span>
        </div>
      ) : (
        <div className="sidebar-section-header player-list-embedded-header">
          <span className="sidebar-hint" style={{ margin: 0 }}>
            Conectados na sala
          </span>
          <span className="sidebar-badge">{playerArray.length}</span>
        </div>
      )}
      <p className="sidebar-hint" style={{ marginTop: embedded ? 0 : undefined }}>
        Clique na bolinha para escolher a cor do marcador no mapa.
      </p>
      <div className="players">
        {playerArray.length === 0 ? (
          <p className="sidebar-empty">Ninguém conectado.</p>
        ) : (
          playerArray.map((player) => {
            const editable = canEditColor(player.id)
            const pickerOpen = openPickerFor === player.id
            return (
              <div
                key={player.id}
                className={`player-item ${currentPlayer?.id === player.id ? 'current' : ''}`}
              >
                <div className="player-color-wrap">
                  <button
                    type="button"
                    className={`player-color${editable ? ' is-editable' : ''}`}
                    style={{ backgroundColor: player.color }}
                    title={editable ? 'Escolher cor' : 'Cor do jogador'}
                    aria-label={editable ? `Escolher cor de ${player.name}` : `Cor de ${player.name}`}
                    disabled={!editable}
                    onClick={() => {
                      if (!editable) return
                      setOpenPickerFor(pickerOpen ? null : player.id)
                    }}
                  />
                  {pickerOpen && (
                    <div className="player-color-picker" role="listbox" aria-label="Cores">
                      {COLOR_OPTIONS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          role="option"
                          aria-selected={player.color === color}
                          className={`player-color-swatch${player.color === color ? ' is-active' : ''}`}
                          style={{ backgroundColor: color }}
                          onClick={() => {
                            setPlayerColor(player.id, color)
                            setOpenPickerFor(null)
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <div className="player-meta">
                  <span className="player-name">{player.name}</span>
                  {currentPlayer?.id === player.id && (
                    <span className="player-you">Você</span>
                  )}
                </div>
                {currentPlayer?.isMaster && currentPlayer?.id !== player.id && (
                  <button
                    type="button"
                    className="kick-btn"
                    onClick={() => handleDisconnect(player.id)}
                    title="Expulsar jogador"
                    aria-label={`Expulsar ${player.name}`}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            )
          })
        )}
      </div>
    </section>
  )
}

/**
 * Avatar de jogador (para uso fora do canvas)
 */
export function PlayerAvatarSimple({ player, onSelect }) {
  return (
    <div
      className={`player-avatar-simple ${player.isSelected ? 'selected' : ''}`}
      onClick={() => onSelect && onSelect(player)}
    >
      <div className="avatar-color" style={{ backgroundColor: player.color }} />
      <span className="avatar-name">{player.name}</span>
    </div>
  )
}

/**
 * Painel compacto de convite (header)
 */
export function InvitePanel() {
  const [copied, setCopied] = React.useState(false)

  const currentRoom = useGameStore((state) => state.currentRoom)
  const inviteCode = currentRoom?.inviteCode || ''

  const copyToClipboard = async () => {
    if (!inviteCode) return
    try {
      await navigator.clipboard.writeText(inviteCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Erro ao copiar:', err)
    }
  }

  if (!currentRoom) return null

  return (
    <div className="invite-panel">
      <span className="invite-label">Convite</span>
      <input
        type="text"
        className="invite-code-input"
        value={inviteCode}
        readOnly
        aria-label="Código de convite"
      />
      <button
        type="button"
        className="invite-copy-btn"
        onClick={copyToClipboard}
        disabled={!inviteCode}
        title="Copiar código"
      >
        {copied ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  )
}

export default PlayerList
