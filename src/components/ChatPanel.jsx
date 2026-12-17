import React, { useEffect, useRef, useState } from 'react'
import { downloadChatLog } from '../data/threatsLibrary'
import { useGameStore } from '../stores/gameStore'

/**
 * Chat da mesa + /roll /me /ooc /nick
 */
export function ChatPanel({ compact = false }) {
  const chatLog = useGameStore((s) => s.chatLog)
  const showChat = useGameStore((s) => s.ui?.showChat)
  const sendChatMessage = useGameStore((s) => s.sendChatMessage)
  const [text, setText] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth' })
  }, [chatLog?.length])

  if (!showChat) return null

  const onSubmit = (e) => {
    e.preventDefault()
    sendChatMessage(text)
    setText('')
  }

  return (
    <div className={`chat-panel ${compact ? 'chat-panel--compact' : ''} ${collapsed ? 'chat-panel--collapsed' : ''}`}>
      <header className="chat-panel__head">
        <strong>Chat</strong>
        <div className="chat-panel__head-actions">
          <button
            type="button"
            className="chat-panel__toggle"
            onClick={() => downloadChatLog(chatLog || [])}
            title="Exportar histórico"
          >
            Exp
          </button>
          <button type="button" className="chat-panel__toggle" onClick={() => setCollapsed((v) => !v)}>
            {collapsed ? 'Abrir' : 'Min'}
          </button>
        </div>
      </header>
      {!collapsed && (
        <>
          <div className="chat-panel__log" role="log">
            {(chatLog || []).map((entry) => {
              const data = entry.data || {}
              const kind = data.kind || 'say'
              const name = data.name || 'Jogador'
              return (
                <div key={entry.id || entry.at} className={`chat-line chat-line--${kind}`}>
                  {kind === 'me' && (
                    <span>
                      * <em>{name}</em> {data.message}
                    </span>
                  )}
                  {kind === 'ooc' && (
                    <span>
                      <strong>{name}</strong> (OOC): {data.message}
                    </span>
                  )}
                  {kind === 'roll' && (
                    <span>
                      <strong>{name}</strong> rolou <code>{data.message}</code>
                    </span>
                  )}
                  {kind === 'system' && <span className="chat-line__sys">{data.message}</span>}
                  {kind === 'say' && (
                    <span>
                      <strong>{name}</strong>: {data.message}
                    </span>
                  )}
                </div>
              )
            })}
            <div ref={endRef} />
          </div>
          <form className="chat-panel__form" onSubmit={onSubmit}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="/roll 1d20+3 · /me · /ooc · texto"
              autoComplete="off"
            />
            <button type="submit">Enviar</button>
          </form>
        </>
      )}
    </div>
  )
}

export default ChatPanel
