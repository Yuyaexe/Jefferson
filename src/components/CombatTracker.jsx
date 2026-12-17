import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  addLog,
  advanceTurn,
  combatantFromSheet,
  combatantNpc,
  loadCombat,
  pushCombatantVitalsToLibrary,
  rollInitiativeForCombatant,
  saveCombat,
  sortByInitiative,
  syncCombatantsFromLibrary
} from '../data/ordemParanormalCombat'
import { listSheetSummaries, loadLibrary, sheetLabel } from '../data/ordemParanormalSheet'

function clamp(n, max) {
  const v = Number(n)
  if (!Number.isFinite(v)) return 0
  return Math.max(0, Math.min(max, v))
}

function VitalMini({ label, kind, current, max, onChange }) {
  const pct = max > 0 ? Math.min(100, (current / max) * 100) : 0
  return (
    <div className={`ct-vital ct-vital--${kind}`}>
      <span className="ct-vital-label">{label}</span>
      <div className="ct-vital-bar">
        <div className="ct-vital-fill" style={{ width: `${pct}%` }} />
        <div className="ct-vital-nums">
          <input
            type="number"
            value={current}
            min={0}
            max={max}
            onChange={(e) => onChange({ current: clamp(e.target.value, max), max })}
          />
          <span>/</span>
          <input
            type="number"
            value={max}
            min={0}
            onChange={(e) => {
              const nextMax = Math.max(0, Number(e.target.value) || 0)
              onChange({ current: clamp(current, nextMax), max: nextMax })
            }}
          />
        </div>
      </div>
      <div className="ct-vital-delta">
        <button type="button" onClick={() => onChange({ current: clamp(current - 1, max), max })}>
          −
        </button>
        <button type="button" onClick={() => onChange({ current: clamp(current + 1, max), max })}>
          +
        </button>
      </div>
    </div>
  )
}

/**
 * Mesa de combate: várias fichas + NPCs, iniciativa e turnos.
 */
export function CombatTracker({ open, onClose, onOpenSheet }) {
  const [combat, setCombat] = useState(() => loadCombat())
  const [library, setLibrary] = useState(() => loadLibrary())
  const [selected, setSelected] = useState(() => new Set())
  const [npcName, setNpcName] = useState('Ameaça')
  const [npcHp, setNpcHp] = useState(20)
  const [flash, setFlash] = useState('')

  const summaries = useMemo(() => listSheetSummaries(library), [library])

  const persist = useCallback((next) => {
    setCombat(next)
    saveCombat(next)
  }, [])

  useEffect(() => {
    if (!open) return undefined
    const lib = loadLibrary()
    setLibrary(lib)
    const loaded = syncCombatantsFromLibrary(loadCombat(), lib)
    setCombat(loaded)
    const onKey = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault()
        onClose?.()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose])

  const ordered = combat.combatants || []
  const current = ordered[combat.turnIndex] || null
  const inCombatIds = useMemo(
    () => new Set(ordered.filter((c) => c.sheetId).map((c) => c.sheetId)),
    [ordered]
  )

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const addSelectedSheets = () => {
    const lib = loadLibrary()
    setLibrary(lib)
    const toAdd = [...selected]
      .map((id) => lib.sheets[id])
      .filter(Boolean)
      .filter((s) => !inCombatIds.has(s.id))
    if (toAdd.length === 0) {
      setFlash('Selecione fichas que ainda não estão no combate.')
      return
    }
    const combatants = [...ordered, ...toAdd.map(combatantFromSheet)]
    persist(
      addLog(
        { ...combat, active: true, combatants },
        `Entrou: ${toAdd.map(sheetLabel).join(', ')}`
      )
    )
    setSelected(new Set())
    setFlash(`${toAdd.length} ficha(s) no combate`)
  }

  const addAllSheets = () => {
    const lib = loadLibrary()
    setLibrary(lib)
    const missing = (lib.order || [])
      .map((id) => lib.sheets[id])
      .filter(Boolean)
      .filter((s) => !inCombatIds.has(s.id))
    if (missing.length === 0) {
      setFlash('Todas as fichas já estão no combate.')
      return
    }
    const combatants = [...ordered, ...missing.map(combatantFromSheet)]
    persist(
      addLog(
        { ...combat, active: true, combatants },
        `Todas as fichas: ${missing.map(sheetLabel).join(', ')}`
      )
    )
    setFlash(`${missing.length} ficha(s) adicionadas`)
  }

  const addNpc = () => {
    const npc = combatantNpc({ name: npcName, vidaMax: Number(npcHp) || 1 })
    persist(
      addLog({ ...combat, active: true, combatants: [...ordered, npc] }, `NPC: ${npc.name}`)
    )
  }

  const removeCombatant = (id) => {
    const combatants = ordered.filter((c) => c.id !== id)
    let turnIndex = combat.turnIndex
    if (turnIndex >= combatants.length) turnIndex = Math.max(0, combatants.length - 1)
    persist(addLog({ ...combat, combatants, turnIndex }, 'Combatente removido'))
  }

  const updateCombatant = (id, patch, { syncLibrary = true } = {}) => {
    const combatants = ordered.map((c) => (c.id === id ? { ...c, ...patch } : c))
    const next = { ...combat, combatants }
    persist(next)
    const updated = combatants.find((c) => c.id === id)
    if (syncLibrary && updated?.kind === 'sheet') {
      const lib = pushCombatantVitalsToLibrary(updated)
      setLibrary(lib)
    }
  }

  const setVital = (id, key, value) => {
    updateCombatant(id, { [key]: value })
  }

  const rollAllInitiative = () => {
    const lib = loadLibrary()
    setLibrary(lib)
    const rolled = ordered.map((c) => rollInitiativeForCombatant(c, lib))
    const combatants = sortByInitiative(rolled)
    persist(
      addLog(
        { ...combat, active: true, combatants, turnIndex: 0, round: 1 },
        'Iniciativa rolada — ordem definida'
      )
    )
    setFlash('Iniciativa rolada')
  }

  const startOrResort = () => {
    const combatants = sortByInitiative(ordered)
    persist(
      addLog(
        { ...combat, active: true, combatants, turnIndex: 0, round: Math.max(1, combat.round || 1) },
        'Combate pronto — 1º turno'
      )
    )
  }

  const nextTurn = () => persist(advanceTurn(combat))

  const endCombat = () => {
    if (!window.confirm('Encerrar combate e limpar a lista?')) return
    const next = {
      ...combat,
      active: false,
      round: 1,
      turnIndex: 0,
      combatants: [],
      log: []
    }
    persist(next)
    setFlash('Combate encerrado')
  }

  if (!open) return null

  return (
    <div className="ct-overlay" role="dialog" aria-modal="true" aria-label="Combate">
      <div className="ct-panel">
        <header className="ct-header">
          <div className="ct-header-title">
            <div className="ct-round-badge" title="Rodada">
              <span>R</span>
              <strong>{combat.round || 1}</strong>
            </div>
            <div>
              <h2>Combate</h2>
              <p className="ct-sub">
                {ordered.length === 0
                  ? 'Monte o encontro com fichas e NPCs'
                  : current
                    ? <>Turno de <strong className="ct-current-name">{current.name}</strong></>
                    : `${ordered.length} combatentes`}
              </p>
            </div>
          </div>
          <div className="ct-header-actions">
            {flash ? <span className="ct-flash">{flash}</span> : null}
            <button type="button" className="cs-ghost-btn" onClick={onClose}>
              Fechar
            </button>
          </div>
        </header>

        <div className="ct-body">
          <aside className="ct-sidebar">
            <h3>Fichas da biblioteca</h3>
            <p className="ct-hint">Marque e adicione ao combate (todas ficam visíveis juntas).</p>
            <ul className="ct-sheet-list">
              {summaries.map((s) => {
                const already = inCombatIds.has(s.id)
                return (
                  <li key={s.id}>
                    <label className={already ? 'is-in' : ''}>
                      <input
                        type="checkbox"
                        disabled={already}
                        checked={already || selected.has(s.id)}
                        onChange={() => !already && toggleSelect(s.id)}
                      />
                      <span className="ct-sheet-name">{s.label}</span>
                      <span className="ct-sheet-meta">
                        {s.classe || '—'} · NEX {s.nex}%
                        {already ? ' · no combate' : ''}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
            <div className="ct-sidebar-actions">
              <button type="button" className="cs-primary-btn" onClick={addSelectedSheets}>
                + Selecionadas
              </button>
              <button type="button" className="cs-ghost-btn" onClick={addAllSheets}>
                + Todas as fichas
              </button>
            </div>

            <h3 className="ct-npc-title">NPC / ameaça</h3>
            <div className="ct-npc-form">
              <input
                type="text"
                value={npcName}
                onChange={(e) => setNpcName(e.target.value)}
                placeholder="Nome"
              />
              <label>
                PV
                <input
                  type="number"
                  min={1}
                  value={npcHp}
                  onChange={(e) => setNpcHp(Number(e.target.value) || 1)}
                />
              </label>
              <button type="button" className="cs-ghost-btn" onClick={addNpc}>
                + NPC
              </button>
            </div>
          </aside>

          <section className="ct-main">
            <div className="ct-toolbar">
              <button
                type="button"
                className="cs-primary-btn"
                onClick={rollAllInitiative}
                disabled={ordered.length === 0}
              >
                Rolar iniciativas
              </button>
              <button
                type="button"
                className="cs-ghost-btn"
                onClick={startOrResort}
                disabled={ordered.length === 0}
              >
                Ordenar / começar
              </button>
              <button
                type="button"
                className="cs-ghost-btn"
                onClick={nextTurn}
                disabled={ordered.length === 0}
              >
                Próximo turno →
              </button>
              <button
                type="button"
                className="cs-ghost-btn cs-icon-btn--danger"
                onClick={endCombat}
                disabled={ordered.length === 0}
              >
                Encerrar
              </button>
            </div>

            {ordered.length === 0 ? (
              <p className="ct-empty">
                Adicione fichas da biblioteca (ou NPCs) à esquerda para montar o combate.
              </p>
            ) : (
              <div className="ct-cards">
                {ordered.map((c, index) => {
                  const isTurn = index === combat.turnIndex
                  return (
                    <article
                      key={c.id}
                      className={`ct-card${isTurn ? ' is-turn' : ''}${
                        c.vida.current <= 0 ? ' is-down' : ''
                      }`}
                    >
                      <header className="ct-card-head">
                        <div className="ct-card-init">
                          <input
                            type="number"
                            title="Iniciativa"
                            value={c.initiative}
                            onChange={(e) =>
                              updateCombatant(
                                c.id,
                                { initiative: Number(e.target.value) || 0 },
                                { syncLibrary: false }
                              )
                            }
                          />
                          <span>INI</span>
                        </div>
                        <div className="ct-card-identity">
                          <strong>{c.name}</strong>
                          <span>
                            {c.classe || (c.kind === 'npc' ? 'NPC' : '—')}
                            {c.kind === 'sheet' ? ` · NEX ${c.nex}%` : ''}
                            {isTurn ? ' · TURNO' : ''}
                          </span>
                          {c.initiativeDetail ? (
                            <em className="ct-init-detail">{c.initiativeDetail}</em>
                          ) : null}
                        </div>
                        <div className="ct-card-actions">
                          {c.sheetId ? (
                            <button
                              type="button"
                              className="cs-ghost-btn"
                              onClick={() => onOpenSheet?.(c.sheetId)}
                            >
                              Ficha
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="cs-ghost-btn"
                            onClick={() => removeCombatant(c.id)}
                          >
                            Remover
                          </button>
                        </div>
                      </header>

                      <VitalMini
                        label="VIDA"
                        kind="vida"
                        current={c.vida.current}
                        max={c.vida.max}
                        onChange={(v) => setVital(c.id, 'vida', v)}
                      />
                      {(c.kind === 'sheet' || c.sanidade.max > 0) && (
                        <VitalMini
                          label="SAN"
                          kind="sanidade"
                          current={c.sanidade.current}
                          max={c.sanidade.max}
                          onChange={(v) => setVital(c.id, 'sanidade', v)}
                        />
                      )}
                      {(c.kind === 'sheet' || c.esforco.max > 0) && (
                        <VitalMini
                          label="PE"
                          kind="esforco"
                          current={c.esforco.current}
                          max={c.esforco.max}
                          onChange={(v) => setVital(c.id, 'esforco', v)}
                        />
                      )}

                      <input
                        className="ct-conditions"
                        type="text"
                        placeholder="Condições / notas rápidas…"
                        value={c.conditions || ''}
                        onChange={(e) =>
                          updateCombatant(
                            c.id,
                            { conditions: e.target.value },
                            { syncLibrary: false }
                          )
                        }
                      />
                    </article>
                  )
                })}
              </div>
            )}

            {combat.log?.length > 0 && (
              <details className="ct-log">
                <summary>Log do combate</summary>
                <ul>
                  {[...combat.log].reverse().map((entry) => (
                    <li key={entry.t + entry.text}>
                      <time>{new Date(entry.t).toLocaleTimeString('pt-BR')}</time> {entry.text}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

export default CombatTracker
