import React, { useEffect, useState } from 'react'
import { CharacterSheet } from '../components/CharacterSheet'
import { ChatPanel } from '../components/ChatPanel'
import { CombatTracker } from '../components/CombatTracker'
import { FogOfWar } from '../components/FogOfWar'
import { LocalBookViewer } from '../components/LocalBookViewer'
import { Map3D } from '../components/Map3D'
import { PlayerHud } from '../components/PlayerHud'
import { useGameStore } from '../stores/gameStore'

function roleLabel(viewRole, isMaster) {
  if (viewRole === 'spectator') return 'Telespectador'
  if (viewRole === 'player') return 'Jogador'
  if (isMaster) return 'Mestre'
  return 'Jogador'
}

export function GameView() {
  const [playerName, setPlayerName] = useState('')
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [combatOpen, setCombatOpen] = useState(false)
  const [bookOpen, setBookOpen] = useState(false)
  const [bookPage, setBookPage] = useState(null)
  const [focusSheetId, setFocusSheetId] = useState(null)

  const openSheet = (sheetId = null) => {
    setFocusSheetId(sheetId)
    setSheetOpen(true)
  }

  const closeSheet = () => {
    setSheetOpen(false)
    setFocusSheetId(null)
  }

  const openBook = (page = null) => {
    setBookPage(page != null ? Number(page) || 1 : null)
    setBookOpen(true)
  }

  const closeBook = () => {
    setBookOpen(false)
    setBookPage(null)
  }

  const currentPlayer = useGameStore((state) => state.currentPlayer)
  const currentRoom = useGameStore((state) => state.currentRoom)
  const connect = useGameStore((state) => state.connect)
  const joinRoom = useGameStore((state) => state.joinRoom)
  const leaveRoom = useGameStore((state) => state.leaveRoom)
  const setViewRole = useGameStore((state) => state.setViewRole)
  const toggleUiHidden = useGameStore((state) => state.toggleUiHidden)
  const claimDirectorCamera = useGameStore((state) => state.claimDirectorCamera)
  const hydratePersistedAssets = useGameStore((state) => state.hydratePersistedAssets)
  const connectionError = useGameStore((state) => state.connection?.error)
  const isMaster = currentPlayer?.isMaster || false
  const isConnected = useGameStore((state) => state.connection?.isConnected)
  const viewRole = useGameStore((state) => state.ui?.viewRole) || 'master'
  const uiHidden = useGameStore((state) => state.ui?.uiHidden)
  const directorId = useGameStore((state) => state.ui?.directorId)

  useEffect(() => {
    try {
      localStorage.removeItem('rpg-maestro-store')
    } catch {
      /* ignore */
    }

    let cancelled = false
    ;(async () => {
      try {
        await hydratePersistedAssets()
      } catch {
        /* ignore */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [hydratePersistedAssets])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const view = params.get('view')
    if (view === 'spectator' || view === 'display') {
      setViewRole('spectator')
    } else if (view === 'player') {
      setViewRole('player')
    }
  }, [setViewRole])

  const enterAs = async ({ isMaster: asMaster, role }) => {
    if (!playerName.trim() || busy) return
    setBusy(true)
    setLocalError('')
    try {
      const online = await connect(null, playerName.trim(), { isMaster: asMaster })
      if (!online) {
        setLocalError(
          'Servidor indisponível. No PC host: npm run server + npm run dev (mesmo Wi‑Fi).'
        )
        useGameStore.getState().disconnect()
        return
      }
      const room = await joinRoom({ isMaster: asMaster })
      if (!room) {
        setLocalError(
          useGameStore.getState().connection?.error ||
            'A mesa ainda não foi aberta. Peça ao mestre para Abrir mesa.'
        )
        useGameStore.getState().disconnect()
        return
      }
      setViewRole(role)
      if (asMaster && role === 'master') {
        claimDirectorCamera()
      }
    } catch (error) {
      setLocalError(error?.message || 'Falha ao entrar na mesa.')
      useGameStore.getState().disconnect()
    } finally {
      setBusy(false)
    }
  }

  const handleHostGame = async () => {
    if (!playerName.trim() || busy) return
    setBusy(true)
    setLocalError('')
    try {
      const online = await connect(null, playerName.trim(), { isMaster: true })
      const player = useGameStore.getState().currentPlayer
      await useGameStore.getState().createRoom({
        name: `Mesa de ${playerName.trim()}`,
        master: player?.id,
        isPublic: true
      })
      setViewRole('master')
      claimDirectorCamera()
      if (!online) {
        setLocalError(
          'Servidor offline — partida local. Para Wi‑Fi: npm run server no host.'
        )
      }
    } catch (error) {
      setLocalError(error?.message || 'Não foi possível abrir a mesa.')
    } finally {
      setBusy(false)
    }
  }

  if (!currentPlayer || !currentRoom) {
    return (
      <div className="game-start">
        <div className="game-start-bg" aria-hidden="true" />
        <div className="game-start-inner">
          <header className="game-start-brand">
            <p className="game-start-eyebrow">Stable 0.1.0 · Mesa · Ficha · Combate · Livro</p>
            <h1>RPG Maestro</h1>
            <div className="game-start-rule" aria-hidden="true" />
            <p className="game-start-tagline">Ferramentas de Ordem Paranormal para a sua mesa.</p>
          </header>

          <div className="player-setup">
            <label className="game-start-name">
              <span>Seu nome</span>
              <input
                type="text"
                placeholder="Como quer ser chamado"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                disabled={busy}
                autoComplete="nickname"
              />
            </label>

            <div className="game-start-tools">
              <button type="button" className="game-tool-card game-tool-card--sheet" onClick={() => openSheet()}>
                <span className="game-tool-kicker">Offline</span>
                <strong>Ficha</strong>
                <span className="game-tool-desc">Biblioteca de agentes estilo C.R.I.S.</span>
              </button>
              <button
                type="button"
                className="game-tool-card game-tool-card--combat"
                onClick={() => setCombatOpen(true)}
              >
                <span className="game-tool-kicker">Offline</span>
                <strong>Combate</strong>
                <span className="game-tool-desc">Várias fichas, iniciativa e turnos.</span>
              </button>
              <button
                type="button"
                className="game-tool-card game-tool-card--book"
                onClick={() => openBook()}
              >
                <span className="game-tool-kicker">Só neste PC</span>
                <strong>Livro</strong>
                <span className="game-tool-desc">Seu PDF local, busca e anotações.</span>
              </button>
            </div>

            <div className="game-start-mesa">
              <h2>Entrar na mesa 3D</h2>
              <div className="game-start-mesa-actions">
                <button
                  type="button"
                  className="game-btn game-btn--primary"
                  onClick={handleHostGame}
                  disabled={busy || !playerName.trim()}
                >
                  {busy ? 'Abrindo…' : 'Abrir mesa'}
                </button>
                <button
                  type="button"
                  className="game-btn"
                  onClick={() => enterAs({ isMaster: true, role: 'master' })}
                  disabled={busy || !playerName.trim()}
                >
                  Entrar mestre
                </button>
                <button
                  type="button"
                  className="game-btn"
                  onClick={() => enterAs({ isMaster: false, role: 'player' })}
                  disabled={busy || !playerName.trim()}
                >
                  Entrar jogador
                </button>
                <button
                  type="button"
                  className="game-btn game-btn--ghost"
                  onClick={() => enterAs({ isMaster: false, role: 'spectator' })}
                  disabled={busy || !playerName.trim()}
                >
                  TV
                </button>
              </div>
            </div>

            {(localError || connectionError) && (
              <p className="game-start-error">{localError || connectionError}</p>
            )}
          </div>

          <p className="game-start-hint">
            Mesmo Wi‑Fi: no host rode <code>npm run server</code> + <code>npm run dev</code>. Nos
            outros aparelhos use o IP do host na porta <code>4000</code>.
          </p>
        </div>

        <CharacterSheet
          open={sheetOpen}
          onClose={closeSheet}
          focusSheetId={focusSheetId}
          onOpenBook={openBook}
        />
        <CombatTracker
          open={combatOpen}
          onClose={() => setCombatOpen(false)}
          onOpenSheet={(id) => {
            setCombatOpen(false)
            openSheet(id)
          }}
        />
        <LocalBookViewer open={bookOpen} onClose={closeBook} initialPage={bookPage} />
      </div>
    )
  }

  const hideChrome = viewRole === 'spectator' || uiHidden

  return (
    <div
      className={`game-view${hideChrome ? ' game-view--display' : ''}${
        viewRole === 'spectator' ? ' game-view--spectator' : ''
      }`}
    >
      {!hideChrome && (
        <header className="game-header">
          <h2 className="game-title">{currentRoom?.name || 'Mesa'}</h2>
          <div className="status">
            {isConnected ? 'Online' : 'Local'}
            {' · '}
            {roleLabel(viewRole, isMaster)}
            {isMaster && viewRole === 'master' && (
              <>
                <button
                  type="button"
                  className="game-leave-btn"
                  onClick={() => toggleUiHidden()}
                  title="Esconder UI (H) — útil pra compartilhar tela"
                  style={{
                    marginLeft: 12,
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: '1px solid rgba(255,255,255,0.25)',
                    background: 'rgba(0,0,0,0.35)',
                    color: 'inherit',
                    cursor: 'pointer'
                  }}
                >
                  Esconder UI
                </button>
                <button
                  type="button"
                  className="game-leave-btn"
                  onClick={() => claimDirectorCamera()}
                  title="TV / telespectadores seguem sua câmera"
                  style={{
                    marginLeft: 8,
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: '1px solid rgba(255,255,255,0.25)',
                    background:
                      directorId === currentPlayer?.id
                        ? 'rgba(60,120,80,0.55)'
                        : 'rgba(0,0,0,0.35)',
                    color: 'inherit',
                    cursor: 'pointer'
                  }}
                >
                  {directorId === currentPlayer?.id
                    ? 'Câmera da TV (você)'
                    : 'Assumir câmera da TV'}
                </button>
              </>
            )}
            <button type="button" className="game-chip game-chip--sheet" onClick={() => openSheet()} title="Ficha">
              Ficha
            </button>
            <button
              type="button"
              className="game-chip game-chip--combat"
              onClick={() => setCombatOpen(true)}
              title="Combate"
            >
              Combate
            </button>
            <button
              type="button"
              className="game-chip game-chip--book"
              onClick={() => openBook()}
              title="Livro PDF local"
            >
              Livro
            </button>
            <button type="button" className="game-chip" onClick={() => leaveRoom()} title="Sair da mesa">
              Sair
            </button>
          </div>
        </header>
      )}

      {hideChrome && uiHidden && viewRole === 'master' && (
        <button
          type="button"
          onClick={() => toggleUiHidden(false)}
          style={{
            position: 'fixed',
            top: 10,
            right: 10,
            zIndex: 50,
            padding: '6px 10px',
            borderRadius: 6,
            border: '1px solid rgba(255,255,255,0.3)',
            background: 'rgba(0,0,0,0.5)',
            color: '#fff',
            cursor: 'pointer'
          }}
        >
          Mostrar UI (H)
        </button>
      )}

      <main className="game-main">
        <div className="map-wrapper">
          <Map3D />
          <FogOfWar />
        </div>
      </main>

      {!hideChrome && (
        <>
          <PlayerHud
            onOpenSheet={(id) => openSheet(id)}
            onOpenCombat={() => setCombatOpen(true)}
          />
          <ChatPanel />
        </>
      )}

      {viewRole === 'spectator' && (
        <div className="spectator-badge" aria-hidden="true">
          Transmissão · TV
        </div>
      )}

      <CharacterSheet
        open={sheetOpen}
        onClose={closeSheet}
        focusSheetId={focusSheetId}
        onOpenBook={openBook}
      />
      <CombatTracker
        open={combatOpen}
        onClose={() => setCombatOpen(false)}
        onOpenSheet={(id) => {
          setCombatOpen(false)
          openSheet(id)
        }}
      />
      <LocalBookViewer open={bookOpen} onClose={closeBook} initialPage={bookPage} />
    </div>
  )
}

export default GameView
