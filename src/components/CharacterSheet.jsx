import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ATTRIBUTES,
  SKILLS,
  SHEET_TABS,
  TREINO_STEPS,
  attrDiceLabel,
  clampVital,
  computeDefesa,
  computeEsquiva,
  computeRitualDt,
  createAbility,
  createAttack,
  createInventoryItem,
  createRitualCard,
  createBlankLibrarySheet,
  createDefaultSheet,
  createExampleSheet,
  createTutorialExampleSheet,
  addSheetToLibrary,
  downloadLibraryJson,
  duplicateSheetInLibrary,
  importLibraryJson,
  listSheetSummaries,
  loadLibrary,
  loadSheet,
  removeSheetFromLibrary,
  rollAttributeCheck,
  rollDiceExpression,
  rollMany,
  rollSkillCheck,
  saveLibrary,
  skillBonus,
  skillDisplayName,
  snapTreino
} from '../data/ordemParanormalSheet'
import {
  CLASSES,
  ORIGINS,
  NEX_STEPS,
  applyClassAndOrigin,
  attributePointsRemaining,
  attributePointBudget,
  attributePointsSpent,
  countTrainedSkills,
  maxAttributeForNex,
  nexProgressHint,
  refreshDerivedStats,
  skillTrainingBudget
} from '../data/ordemParanormalRules'
import { SheetRulesPanel } from './SheetRulesPanel'
import AbilityPicker from './AbilityPicker'
import RitualPicker from './RitualPicker'
import ItemPicker from './ItemPicker'
import { getSkillHelp } from '../data/ordemParanormalSkillHelp'
import { ritualPeCost } from '../data/ordemParanormalRituals'

/** Centros dos círculos no artefato C.R.I.S. (public/cris/attributes.png). */
const ATTR_POS = {
  agi: { x: 50, y: 18.2 },
  int: { x: 81.2, y: 40.8 },
  vig: { x: 69.2, y: 77.8 },
  pre: { x: 30.8, y: 77.8 },
  for: { x: 18.8, y: 40.8 }
}

function DiceIcon({ className = '' }) {
  return (
    <img
      className={`cs-dice-img ${className}`.trim()}
      src="/cris/d20.png"
      alt=""
      width={18}
      height={18}
      draggable={false}
    />
  )
}

function Field({ label, value, onChange, type = 'text', suffix, className = '', min, max }) {
  return (
    <label className={`cs-field ${className}`.trim()}>
      <span className="cs-field-label">{label}</span>
      <div className="cs-field-input-wrap">
        <input
          type={type}
          value={value ?? ''}
          min={min}
          max={max}
          onChange={(e) => {
            if (type === 'number') {
              const n = e.target.value === '' ? 0 : Number(e.target.value)
              onChange(Number.isFinite(n) ? n : 0)
            } else {
              onChange(e.target.value)
            }
          }}
        />
        {suffix ? <span className="cs-field-suffix">{suffix}</span> : null}
      </div>
    </label>
  )
}

function VitalBar({ label, kind, current, max, onChangeCurrent, onChangeMax }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (current / max) * 100)) : 0
  const step = (delta) => onChangeCurrent(clampVital(current + delta, max))
  return (
    <div className={`cs-vital cs-vital--${kind}`}>
      <span className="cs-vital-label">{label}</span>
      <div className="cs-vital-bar">
        <div className="cs-vital-fill" style={{ width: `${pct}%` }} aria-hidden="true" />
        <div className="cs-vital-nums">
          <input
            type="number"
            value={current}
            min={0}
            max={max}
            onChange={(e) => onChangeCurrent(clampVital(e.target.value, max))}
          />
          <span className="cs-vital-sep">/</span>
          <input
            type="number"
            value={max}
            min={0}
            onChange={(e) => {
              const nextMax = Math.max(0, Number(e.target.value) || 0)
              onChangeMax(nextMax)
              onChangeCurrent(clampVital(current, nextMax))
            }}
          />
        </div>
      </div>
      <div className="cs-vital-steppers">
        <button type="button" onClick={() => step(-5)} title="-5">
          «
        </button>
        <button type="button" onClick={() => step(-1)} title="-1">
          ‹
        </button>
        <button type="button" onClick={() => step(1)} title="+1">
          ›
        </button>
        <button type="button" onClick={() => step(5)} title="+5">
          »
        </button>
      </div>
    </div>
  )
}

/**
 * Modal fullscreen — ficha visual estilo C.R.I.S.
 */
export function CharacterSheet({ open, onClose, focusSheetId = null, onOpenBook }) {
  const [library, setLibrary] = useState(() => loadLibrary())
  const [sheet, setSheet] = useState(() => loadSheet())
  const [tab, setTab] = useState('combate')
  const [filter, setFilter] = useState('')
  const [rollExpr, setRollExpr] = useState('')
  const [lastRoll, setLastRoll] = useState(null)
  const [savedFlash, setSavedFlash] = useState(false)
  const [rollTimes, setRollTimes] = useState(1)
  const [quickKind, setQuickKind] = useState('skill') // skill | attr | damage
  const [quickSkill, setQuickSkill] = useState('pontaria')
  const [quickAttr, setQuickAttr] = useState('agi')
  const [quickDamage, setQuickDamage] = useState('1d10')
  const [showPicker, setShowPicker] = useState(false)
  const [skillHelpId, setSkillHelpId] = useState(null)
  const [abilityPickerOpen, setAbilityPickerOpen] = useState(false)
  const [ritualPickerOpen, setRitualPickerOpen] = useState(false)
  const [itemPickerOpen, setItemPickerOpen] = useState(false)

  const summaries = useMemo(() => listSheetSummaries(library), [library])
  const skillHelp = useMemo(
    () => (skillHelpId ? getSkillHelp(skillHelpId) : null),
    [skillHelpId]
  )

  useEffect(() => {
    if (!open) return undefined
    const lib = loadLibrary()
    setLibrary(lib)
    const focused = focusSheetId && lib.sheets[focusSheetId]
    setSheet(focused || lib.sheets[lib.activeId] || loadSheet())
    if (focused) setShowPicker(true)
    const onKey = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        if (abilityPickerOpen) {
          setAbilityPickerOpen(false)
          return
        }
        if (ritualPickerOpen) {
          setRitualPickerOpen(false)
          return
        }
        if (itemPickerOpen) {
          setItemPickerOpen(false)
          return
        }
        if (skillHelpId) {
          setSkillHelpId(null)
          return
        }
        onClose?.()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, onClose, focusSheetId, skillHelpId, abilityPickerOpen, ritualPickerOpen, itemPickerOpen])

  useEffect(() => {
    if (!open || !sheet?.id) return undefined
    const t = window.setTimeout(() => {
      setLibrary((prev) => {
        const nextLib = {
          ...prev,
          activeId: sheet.id,
          sheets: { ...prev.sheets, [sheet.id]: sheet },
          order: prev.order.includes(sheet.id) ? prev.order : [...prev.order, sheet.id]
        }
        saveLibrary(nextLib)
        return nextLib
      })
      setSavedFlash(true)
    }, 400)
    return () => window.clearTimeout(t)
  }, [sheet, open])

  useEffect(() => {
    if (!savedFlash) return undefined
    const t = window.setTimeout(() => setSavedFlash(false), 900)
    return () => window.clearTimeout(t)
  }, [savedFlash])

  const patch = useCallback((updater) => {
    setSheet((prev) => (typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }))
  }, [])

  const selectSheet = (id) => {
    const lib = loadLibrary()
    const target = lib.sheets[id]
    if (!target) return
    // Salva a atual antes de trocar
    const withCurrent = {
      ...lib,
      sheets: { ...lib.sheets, [sheet.id]: sheet },
      activeId: id
    }
    saveLibrary(withCurrent)
    setLibrary(withCurrent)
    setSheet(target)
  }

  const newSheet = () => {
    const blank = createBlankLibrarySheet({ personagem: `Agente ${summaries.length + 1}` })
    const next = addSheetToLibrary(
      {
        ...library,
        sheets: { ...library.sheets, [sheet.id]: sheet }
      },
      blank
    )
    saveLibrary(next)
    setLibrary(next)
    setSheet(blank)
  }

  const dupSheet = () => {
    const base = {
      ...library,
      sheets: { ...library.sheets, [sheet.id]: sheet }
    }
    const next = duplicateSheetInLibrary(base, sheet.id)
    saveLibrary(next)
    setLibrary(next)
    setSheet(next.sheets[next.activeId])
  }

  const deleteSheet = () => {
    if (summaries.length <= 1) {
      window.alert('Precisa ter pelo menos uma ficha.')
      return
    }
    if (!window.confirm(`Apagar a ficha "${sheet.personagem || 'Sem nome'}"?`)) return
    const next = removeSheetFromLibrary(
      {
        ...library,
        sheets: { ...library.sheets, [sheet.id]: sheet }
      },
      sheet.id
    )
    saveLibrary(next)
    setLibrary(next)
    setSheet(next.sheets[next.activeId])
  }

  const defesa = useMemo(() => computeDefesa(sheet), [sheet])
  const esquiva = useMemo(() => computeEsquiva(sheet), [sheet])
  const ritualDt = useMemo(() => computeRitualDt(sheet), [sheet])

  const attrBudget = attributePointBudget(sheet.nex)
  const attrSpent = attributePointsSpent(sheet.attributes)
  const attrLeft = attributePointsRemaining(sheet)
  const attrMax = maxAttributeForNex(sheet.nex)
  const skillBudget = skillTrainingBudget(sheet)
  const skillUsed = countTrainedSkills(sheet)
  const nexHint = nexProgressHint(sheet.nex)

  const filteredAttacks = useMemo(() => {
    const q = filter.trim().toLowerCase()
    const list = sheet.attacks || []
    if (!q) return list
    return list.filter((a) => String(a.nome || '').toLowerCase().includes(q))
  }, [sheet.attacks, filter])

  const doRoll = (expr, times = rollTimes) => {
    setLastRoll(
      rollMany(times, () => {
        const result = rollDiceExpression(expr)
        return { expr: String(expr || ''), ...result, kind: 'damage' }
      })
    )
  }

  const doQuickRoll = () => {
    if (quickKind === 'skill') {
      setLastRoll(rollMany(rollTimes, () => rollSkillCheck(sheet, quickSkill)))
      return
    }
    if (quickKind === 'attr') {
      setLastRoll(rollMany(rollTimes, () => rollAttributeCheck(sheet, quickAttr)))
      return
    }
    doRoll(quickDamage || '1d6', rollTimes)
  }

  const setAttr = (id, raw) => {
    const capped = Math.max(0, Math.min(attrMax, Number(raw) || 0))
    patch((prev) => {
      const next = {
        ...prev,
        attributes: { ...prev.attributes, [id]: capped }
      }
      return prev.lockVitals ? next : refreshDerivedStats(next)
    })
  }

  const setClasse = (classeId) => {
    patch((prev) =>
      applyClassAndOrigin(prev, {
        classeId,
        preserveCurrentVitals: Boolean(prev.lockVitals)
      })
    )
  }

  const setOrigem = (origemId) => {
    patch((prev) =>
      applyClassAndOrigin(prev, {
        origemId,
        preserveCurrentVitals: Boolean(prev.lockVitals)
      })
    )
  }

  const setNex = (nex) => {
    const n = Math.max(0, Math.min(99, Number(nex) || 0))
    patch((prev) => {
      const next = { ...prev, nex: n }
      // Cap atributos se o máximo caiu
      const maxA = maxAttributeForNex(n)
      const attrs = { ...next.attributes }
      for (const key of Object.keys(attrs)) {
        if (attrs[key] > maxA) attrs[key] = maxA
      }
      next.attributes = attrs
      return prev.lockVitals ? { ...next, peTurno: next.peTurno } : refreshDerivedStats(next)
    })
  }

  const loadExample = () => {
    const example = applyClassAndOrigin(
      { ...createExampleSheet(), id: sheet.id || createBlankLibrarySheet().id },
      {
        classeId: 'mundano',
        origemId: 'academico',
        preserveCurrentVitals: false
      }
    )
    example.id = sheet.id
    example.skills.ocultismo = { treino: 5, outros: 0 }
    example.attacks = [createAttack({ nome: 'Katana', dano: '1d10', critico: '19' })]
    example.personagem = '231'
    setSheet(example)
  }

  const loadTutorial = () => {
    const example = applyClassAndOrigin(
      { ...createTutorialExampleSheet(), id: sheet.id },
      {
        classeId: 'especialista',
        origemId: 'militar',
        preserveCurrentVitals: false
      }
    )
    example.id = sheet.id
    example.personagem = 'Agente Tutorial'
    setSheet(example)
  }

  const resetSheet = () => {
    if (!window.confirm('Limpar a ficha atual?')) return
    const fresh = { ...createDefaultSheet(), id: sheet.id, personagem: sheet.personagem || 'Nova ficha' }
    setSheet(fresh)
  }

  const recalcVitals = () => {
    patch((prev) => refreshDerivedStats({ ...prev, lockVitals: false }))
  }

  if (!open) return null

  return (
    <div className="cs-overlay" role="dialog" aria-modal="true" aria-label="Ficha de personagem">
      <div className={`cs-sheet${showPicker ? ' has-picker' : ''}`}>
        {showPicker && (
          <aside className="cs-picker" aria-label="Seletor de fichas">
            <div className="cs-picker-head">
              <strong>Fichas</strong>
              <button type="button" className="cs-ghost-btn" onClick={() => setShowPicker(false)}>
                Ocultar
              </button>
            </div>
            <ul className="cs-picker-list">
              {summaries.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className={`cs-picker-item${s.id === sheet.id ? ' is-active' : ''}`}
                    onClick={() => selectSheet(s.id)}
                  >
                    <span className="cs-picker-name">{s.label}</span>
                    <span className="cs-picker-meta">
                      {s.classe || '—'} · NEX {s.nex}%
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="cs-picker-actions">
              <button type="button" className="cs-primary-btn" onClick={newSheet}>
                + Nova
              </button>
              <button type="button" className="cs-ghost-btn" onClick={dupSheet}>
                Duplicar
              </button>
              <button type="button" className="cs-ghost-btn cs-icon-btn--danger" onClick={deleteSheet}>
                Apagar
              </button>
              <button
                type="button"
                className="cs-ghost-btn"
                onClick={() => downloadLibraryJson(library)}
                title="Exportar biblioteca JSON"
              >
                Exportar
              </button>
              <label className="cs-ghost-btn" style={{ cursor: 'pointer' }}>
                Importar
                <input
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    try {
                      const text = await file.text()
                      const next = importLibraryJson(text, library)
                      saveLibrary(next)
                      setLibrary(next)
                      const active = next.sheets[next.activeId]
                      if (active) setSheet(active)
                      setSavedFlash(true)
                      setTimeout(() => setSavedFlash(false), 1200)
                    } catch (err) {
                      window.alert(err?.message || 'Falha ao importar')
                    }
                  }}
                />
              </label>
            </div>
          </aside>
        )}

        <div className="cs-sheet-main">
        <header className="cs-header">
          {!showPicker && (
            <button
              type="button"
              className="cs-ghost-btn cs-picker-toggle"
              onClick={() => setShowPicker(true)}
              title="Mostrar fichas"
            >
              Fichas
            </button>
          )}
          <div className="cs-portrait" title="Retrato">
            <img src="/cris/profile.png" alt="" draggable={false} />
          </div>
          <div className="cs-header-fields">
            <div className="cs-header-row">
              <Field
                label="Personagem"
                value={sheet.personagem}
                onChange={(v) => patch({ personagem: v })}
              />
              <Field
                label="Jogador"
                value={sheet.jogador || ''}
                onChange={(v) => patch({ jogador: v })}
              />
            </div>
            <div className="cs-header-row">
              <label className="cs-field">
                <span className="cs-field-label">Origem</span>
                <div className="cs-field-input-wrap">
                  <select
                    value={sheet.origemId || ''}
                    onChange={(e) => setOrigem(e.target.value)}
                    aria-label="Origem"
                  >
                    <option value="">— escolher —</option>
                    {ORIGINS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
              <label className="cs-field">
                <span className="cs-field-label">Classe</span>
                <div className="cs-field-input-wrap">
                  <select
                    value={sheet.classeId || ''}
                    onChange={(e) => setClasse(e.target.value)}
                    aria-label="Classe"
                  >
                    <option value="">— escolher —</option>
                    {CLASSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
            </div>
          </div>
          <div className="cs-header-actions">
            <span className={`cs-save-hint${savedFlash ? ' is-on' : ''}`}>Salvo</span>
            <button type="button" className="cs-ghost-btn" onClick={loadTutorial} title="Especialista Militar (tutorial)">
              Tutorial
            </button>
            <button type="button" className="cs-ghost-btn" onClick={loadExample} title="Acadêmico Mundano">
              Exemplo
            </button>
            <button type="button" className="cs-ghost-btn" onClick={resetSheet} title="Limpar ficha">
              Limpar
            </button>
            <button type="button" className="cs-ghost-btn" onClick={onClose} title="Fechar (Esc)">
              Fechar
            </button>
          </div>
        </header>

        <div className="cs-rules-bar">
          <span className={attrLeft < 0 ? 'is-bad' : attrLeft === 0 ? 'is-ok' : ''}>
            Atributos: {attrSpent}/{attrBudget} pts (máx {attrMax})
            {attrLeft !== 0 ? ` · ${attrLeft > 0 ? `${attrLeft} sobrando` : `${Math.abs(attrLeft)} a mais`}` : ''}
          </span>
          <span className={skillUsed > skillBudget ? 'is-bad' : skillUsed === skillBudget ? 'is-ok' : ''}>
            Perícias treinadas: {skillUsed}/{skillBudget}
          </span>
          <span className="cs-rules-hint">{nexHint}</span>
          <label className="cs-lock-vitals">
            <input
              type="checkbox"
              checked={Boolean(sheet.lockVitals)}
              onChange={(e) => patch({ lockVitals: e.target.checked })}
            />
            Travar vitais
          </label>
          <button type="button" className="cs-ghost-btn" onClick={recalcVitals} title="Recalcular PV/PE/SAN">
            Recalcular vitais
          </button>
        </div>

        <div className="cs-body">
          {/* —— Coluna esquerda —— */}
          <aside className="cs-col cs-col--left">
            <section className="cs-attrs" aria-label="Atributos">
              <img
                className="cs-attrs-art"
                src="/cris/attributes.png"
                alt=""
                draggable={false}
              />
              <div className="cs-attrs-budget" title="Pontos de atributo">
                {attrLeft}/{attrBudget}
              </div>
              {ATTRIBUTES.map((attr) => {
                const pos = ATTR_POS[attr.id]
                return (
                  <label
                    key={attr.id}
                    className="cs-attr-node cs-attr-node--cris"
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                    title={`${attr.name} — máx ${attrMax}. Clique no valor ou no d20.`}
                  >
                    <input
                      type="number"
                      min={0}
                      max={attrMax}
                      value={sheet.attributes[attr.id]}
                      onChange={(e) => setAttr(attr.id, e.target.value)}
                      aria-label={attr.name}
                    />
                    <button
                      type="button"
                      className="cs-attr-roll"
                      title={`Rolar ${attr.label} ×${rollTimes}`}
                      onClick={(e) => {
                        e.preventDefault()
                        setLastRoll(rollMany(rollTimes, () => rollAttributeCheck(sheet, attr.id)))
                      }}
                    >
                      <DiceIcon />
                    </button>
                  </label>
                )
              })}
            </section>

            <div className="cs-info-row">
              <label className="cs-box-field">
                <span>NEX</span>
                <select
                  value={NEX_STEPS.includes(Number(sheet.nex)) ? Number(sheet.nex) : sheet.nex}
                  onChange={(e) => setNex(e.target.value)}
                  aria-label="NEX"
                >
                  {NEX_STEPS.map((n) => (
                    <option key={n} value={n}>
                      {n}%
                    </option>
                  ))}
                </select>
              </label>
              <label className="cs-box-field">
                <span>PE/TURNO</span>
                <input
                  type="number"
                  min={0}
                  value={sheet.peTurno}
                  onChange={(e) => patch({ peTurno: Math.max(0, Number(e.target.value) || 0) })}
                />
              </label>
              <label className="cs-box-field cs-box-field--wide">
                <span>DESLOCAMENTO</span>
                <input
                  type="text"
                  value={sheet.deslocamento}
                  onChange={(e) => patch({ deslocamento: e.target.value })}
                />
              </label>
            </div>

            <VitalBar
              label="VIDA"
              kind="vida"
              current={sheet.vitals.vida.current}
              max={sheet.vitals.vida.max}
              onChangeCurrent={(v) =>
                patch((p) => ({ ...p, vitals: { ...p.vitals, vida: { ...p.vitals.vida, current: v } } }))
              }
              onChangeMax={(v) =>
                patch((p) => ({ ...p, vitals: { ...p.vitals, vida: { ...p.vitals.vida, max: v } } }))
              }
            />
            <VitalBar
              label="SANIDADE"
              kind="sanidade"
              current={sheet.vitals.sanidade.current}
              max={sheet.vitals.sanidade.max}
              onChangeCurrent={(v) =>
                patch((p) => ({
                  ...p,
                  vitals: { ...p.vitals, sanidade: { ...p.vitals.sanidade, current: v } }
                }))
              }
              onChangeMax={(v) =>
                patch((p) => ({
                  ...p,
                  vitals: { ...p.vitals, sanidade: { ...p.vitals.sanidade, max: v } }
                }))
              }
            />
            <VitalBar
              label="ESFORÇO"
              kind="esforco"
              current={sheet.vitals.esforco.current}
              max={sheet.vitals.esforco.max}
              onChangeCurrent={(v) =>
                patch((p) => ({
                  ...p,
                  vitals: { ...p.vitals, esforco: { ...p.vitals.esforco, current: v } }
                }))
              }
              onChangeMax={(v) =>
                patch((p) => ({
                  ...p,
                  vitals: { ...p.vitals, esforco: { ...p.vitals.esforco, max: v } }
                }))
              }
            />

            <section className="cs-defense">
              <div className="cs-defense-main">
                <div className="cs-defense-value">
                  <div className="cs-defense-shield">
                    <img src="/cris/shield.png" alt="" draggable={false} />
                    <strong>{defesa}</strong>
                  </div>
                  <span className="cs-defense-label">DEFESA</span>
                </div>
                <div className="cs-defense-breakdown">
                  <span>10</span>
                  <span>+</span>
                  <span title="AGI" className="cs-defense-agi">
                    {sheet.attributes.agi}
                  </span>
                  <span>+</span>
                  <input
                    type="number"
                    title="Equipamento"
                    aria-label="Equipamento"
                    value={sheet.defesa.equip}
                    onChange={(e) =>
                      patch((p) => ({
                        ...p,
                        defesa: { ...p.defesa, equip: Number(e.target.value) || 0 }
                      }))
                    }
                  />
                  <span>+</span>
                  <input
                    type="number"
                    title="Outros"
                    aria-label="Outros na defesa"
                    value={sheet.defesa.outros}
                    onChange={(e) =>
                      patch((p) => ({
                        ...p,
                        defesa: { ...p.defesa, outros: Number(e.target.value) || 0 }
                      }))
                    }
                  />
                </div>
              </div>
              <div className="cs-defense-side">
                <label>
                  <span>BLOQUEIO</span>
                  <input
                    type="number"
                    value={sheet.defesa.bloqueio}
                    onChange={(e) =>
                      patch((p) => ({
                        ...p,
                        defesa: { ...p.defesa, bloqueio: Number(e.target.value) || 0 }
                      }))
                    }
                  />
                </label>
                <div className="cs-defense-esquiva">
                  <span>ESQUIVA</span>
                  <strong>{esquiva}</strong>
                </div>
              </div>
            </section>

            <Field label="Proteção" value={sheet.protecao} onChange={(v) => patch({ protecao: v })} />
            <Field
              label="Resistências"
              value={sheet.resistencias}
              onChange={(v) => patch({ resistencias: v })}
            />
            <Field
              label="Proficiências"
              value={sheet.competencias}
              onChange={(v) => patch({ competencias: v })}
            />
          </aside>

          {/* —— Coluna perícias —— */}
          <section className="cs-col cs-col--skills" aria-label="Perícias">
            <div className="cs-skills-toolbar">
              <h3 className="cs-skills-title">Perícias</h3>
              <span className="cs-skills-budget">
                {skillUsed}/{skillBudget}
              </span>
            </div>
            <div className="cs-skills-list">
              {SKILLS.map((skill) => {
                const row = sheet.skills[skill.id] || { treino: 0, outros: 0 }
                const bonus = skillBonus(sheet, skill.id)
                const trained = Number(row.treino) > 0
                return (
                  <div
                    key={skill.id}
                    className={`cs-skill-row${trained ? ' is-trained' : ''}`}
                  >
                    <button
                      type="button"
                      className="cs-skill-roll-btn"
                      title={`Rolar ${skill.name} ×${rollTimes}`}
                      onClick={() =>
                        setLastRoll(rollMany(rollTimes, () => rollSkillCheck(sheet, skill.id)))
                      }
                    >
                      <DiceIcon />
                    </button>
                    <button
                      type="button"
                      className="cs-skill-name"
                      title={`Regras de ${skill.name}`}
                      onClick={() => {
                        setQuickKind('skill')
                        setQuickSkill(skill.id)
                        setSkillHelpId(skill.id)
                      }}
                    >
                      {skillDisplayName(skill)}
                    </button>
                    <span className="cs-skill-dice">({attrDiceLabel(skill.attr)})</span>
                    <span className="cs-skill-bonus">{bonus}</span>
                    <select
                      className="cs-skill-treino"
                      value={snapTreino(row.treino)}
                      aria-label={`Treino de ${skill.name}`}
                      onChange={(e) => {
                        const treino = snapTreino(e.target.value)
                        patch((p) => {
                          const next = {
                            ...p,
                            skills: {
                              ...p.skills,
                              [skill.id]: { ...p.skills[skill.id], treino }
                            }
                          }
                          if (skill.id === 'reflexos' || skill.id === 'fortitude') {
                            return refreshDerivedStats(next)
                          }
                          return next
                        })
                      }}
                    >
                      {TREINO_STEPS.map((step) => (
                        <option key={step} value={step}>
                          {step}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={row.outros}
                      aria-label={`Outros de ${skill.name}`}
                      onChange={(e) => {
                        const outros = Number(e.target.value) || 0
                        patch((p) => {
                          const next = {
                            ...p,
                            skills: {
                              ...p.skills,
                              [skill.id]: { ...p.skills[skill.id], outros }
                            }
                          }
                          if (skill.id === 'reflexos' || skill.id === 'fortitude') {
                            return refreshDerivedStats(next)
                          }
                          return next
                        })
                      }}
                    />
                  </div>
                )
              })}
            </div>
            <p className="cs-skills-caption">+ Penalidade de carga. * Somente treinada.</p>
          </section>

          {/* —— Coluna abas —— */}
          <section className="cs-col cs-col--right">
            <nav className="cs-tabs" aria-label="Seções">
              {SHEET_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`cs-tab${tab === t.id ? ' is-active' : ''}`}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            <div className="cs-tab-panel">
              {tab === 'combate' && (
                <>
                  <div className="cs-quick-roll" aria-label="Rolagem rápida">
                    <div className="cs-quick-roll-kinds">
                      <button
                        type="button"
                        className={quickKind === 'skill' ? 'is-active' : ''}
                        onClick={() => setQuickKind('skill')}
                      >
                        Perícia
                      </button>
                      <button
                        type="button"
                        className={quickKind === 'attr' ? 'is-active' : ''}
                        onClick={() => setQuickKind('attr')}
                      >
                        Atributo
                      </button>
                      <button
                        type="button"
                        className={quickKind === 'damage' ? 'is-active' : ''}
                        onClick={() => setQuickKind('damage')}
                      >
                        Dano
                      </button>
                    </div>
                    {quickKind === 'skill' && (
                      <select
                        value={quickSkill}
                        onChange={(e) => setQuickSkill(e.target.value)}
                        aria-label="Perícia para rolar"
                      >
                        {SKILLS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    )}
                    {quickKind === 'attr' && (
                      <select
                        value={quickAttr}
                        onChange={(e) => setQuickAttr(e.target.value)}
                        aria-label="Atributo para rolar"
                      >
                        {ATTRIBUTES.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label} — {a.name}
                          </option>
                        ))}
                      </select>
                    )}
                    {quickKind === 'damage' && (
                      <input
                        type="text"
                        className="cs-underline-input"
                        value={quickDamage}
                        onChange={(e) => setQuickDamage(e.target.value)}
                        placeholder="1d10+2"
                        aria-label="Expressão de dano"
                      />
                    )}
                    <label className="cs-roll-times-label">
                      ×
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={rollTimes}
                        onChange={(e) =>
                          setRollTimes(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                        }
                      />
                    </label>
                    <button type="button" className="cs-primary-btn" onClick={doQuickRoll}>
                      Rolar
                    </button>
                  </div>

                  <div className="cs-combat-tools">
                    <input
                      type="search"
                      className="cs-underline-input"
                      placeholder="Filtrar ataques"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    />
                    <div className="cs-roll-row">
                      <input
                        type="text"
                        className="cs-underline-input"
                        placeholder="Rolar dados livres"
                        value={rollExpr}
                        onChange={(e) => setRollExpr(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') doRoll(rollExpr || '1d20')
                        }}
                      />
                      <button
                        type="button"
                        className="cs-dice-btn"
                        onClick={() => doRoll(rollExpr || '1d20')}
                        title="Rolar"
                      >
                        <DiceIcon />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="cs-primary-btn"
                      onClick={() =>
                        patch((p) => ({
                          ...p,
                          attacks: [...(p.attacks || []), createAttack()]
                        }))
                      }
                    >
                      + Novo Ataque
                    </button>
                  </div>

                  <div className="cs-attack-list">
                    {filteredAttacks.length === 0 && (
                      <p className="cs-empty">Nenhum ataque. Adicione um acima.</p>
                    )}
                    {filteredAttacks.map((atk) => (
                      <article key={atk.id} className="cs-attack-card">
                        <div className="cs-attack-top">
                          <input
                            className="cs-attack-name"
                            value={atk.nome}
                            onChange={(e) => {
                              const nome = e.target.value
                              patch((p) => ({
                                ...p,
                                attacks: p.attacks.map((a) =>
                                  a.id === atk.id ? { ...a, nome } : a
                                )
                              }))
                            }}
                          />
                          <button
                            type="button"
                            className="cs-dice-btn"
                            title={`Ataque (${atk.ataqueSkill || 'pontaria'}) ×${rollTimes}`}
                            onClick={() =>
                              setLastRoll(
                                rollMany(rollTimes, () =>
                                  rollSkillCheck(sheet, atk.ataqueSkill || 'pontaria')
                                )
                              )
                            }
                          >
                            <DiceIcon />
                          </button>
                          <button
                            type="button"
                            className="cs-icon-btn cs-icon-btn--danger"
                            title="Remover"
                            onClick={() =>
                              patch((p) => ({
                                ...p,
                                attacks: p.attacks.filter((a) => a.id !== atk.id)
                              }))
                            }
                          >
                            ×
                          </button>
                        </div>
                        <div className="cs-attack-meta cs-attack-meta--cris">
                          <label>
                            <span>Ataque</span>
                            <div className="cs-attack-meta-row">
                              <select
                                value={atk.ataqueSkill || 'pontaria'}
                                onChange={(e) => {
                                  const ataqueSkill = e.target.value
                                  patch((p) => ({
                                    ...p,
                                    attacks: p.attacks.map((a) =>
                                      a.id === atk.id ? { ...a, ataqueSkill } : a
                                    )
                                  }))
                                }}
                                aria-label="Perícia de ataque"
                              >
                                <option value="pontaria">Pontaria</option>
                                <option value="luta">Luta</option>
                              </select>
                              <button
                                type="button"
                                className="cs-link-btn"
                                onClick={() =>
                                  setLastRoll(
                                    rollMany(rollTimes, () =>
                                      rollSkillCheck(sheet, atk.ataqueSkill || 'pontaria')
                                    )
                                  )
                                }
                              >
                                rolar
                              </button>
                            </div>
                          </label>
                          <label>
                            <span>Dano</span>
                            <div className="cs-attack-meta-row">
                              <input
                                value={atk.dano}
                                onChange={(e) => {
                                  const dano = e.target.value
                                  patch((p) => ({
                                    ...p,
                                    attacks: p.attacks.map((a) =>
                                      a.id === atk.id ? { ...a, dano } : a
                                    )
                                  }))
                                }}
                              />
                              <button
                                type="button"
                                className="cs-link-btn"
                                onClick={() => {
                                  setQuickKind('damage')
                                  setQuickDamage(atk.dano)
                                  doRoll(atk.dano)
                                }}
                              >
                                rolar
                              </button>
                            </div>
                          </label>
                          <label>
                            <span>Crítico</span>
                            <input
                              value={atk.critico}
                              onChange={(e) => {
                                const critico = e.target.value
                                patch((p) => ({
                                  ...p,
                                  attacks: p.attacks.map((a) =>
                                    a.id === atk.id ? { ...a, critico } : a
                                  )
                                }))
                              }}
                            />
                          </label>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}

              {tab === 'habilidades' && (
                <div className="cs-ability-panel">
                  <div className="cs-ability-toolbar">
                    <button
                      type="button"
                      className="cs-primary-btn"
                      onClick={() => setAbilityPickerOpen(true)}
                    >
                      + Adicionar Habilidades
                    </button>
                    <button
                      type="button"
                      className="cs-ghost-btn"
                      onClick={() =>
                        patch((p) => ({
                          ...p,
                          abilityCards: [
                            ...(p.abilityCards || []),
                            createAbility({ source: 'custom' })
                          ]
                        }))
                      }
                    >
                      Personalizada
                    </button>
                  </div>
                  <AbilityPicker
                    open={abilityPickerOpen}
                    onClose={() => setAbilityPickerOpen(false)}
                    ownedIds={(sheet.abilityCards || [])
                      .map((h) => h.catalogId)
                      .filter(Boolean)}
                    onAdd={(ability) => {
                      patch((p) => ({
                        ...p,
                        abilityCards: [
                          ...(p.abilityCards || []),
                          createAbility({
                            catalogId: ability.id,
                            nome: ability.name,
                            descricao: [
                              ability.description,
                              ability.prereq ? `Pré-requisito: ${ability.prereq}` : ''
                            ]
                              .filter(Boolean)
                              .join('\n\n'),
                            source: ability.category || 'catalog'
                          })
                        ]
                      }))
                    }}
                  />
                  <div className="cs-ability-list">
                    {(sheet.abilityCards || []).length === 0 && (
                      <p className="cs-empty">Nenhuma habilidade. Escolha classe/origem ou adicione.</p>
                    )}
                    {(sheet.abilityCards || []).map((hab) => (
                      <article key={hab.id} className="cs-ability-card">
                        <div className="cs-ability-top">
                          <input
                            className="cs-ability-name"
                            value={hab.nome}
                            onChange={(e) => {
                              const nome = e.target.value
                              patch((p) => ({
                                ...p,
                                abilityCards: (p.abilityCards || []).map((h) =>
                                  h.id === hab.id ? { ...h, nome } : h
                                )
                              }))
                            }}
                          />
                          <span className="cs-ability-source">{hab.source || 'custom'}</span>
                          <button
                            type="button"
                            className="cs-icon-btn cs-icon-btn--danger"
                            title="Remover"
                            onClick={() =>
                              patch((p) => ({
                                ...p,
                                abilityCards: (p.abilityCards || []).filter((h) => h.id !== hab.id)
                              }))
                            }
                          >
                            ×
                          </button>
                        </div>
                        <textarea
                          className="cs-ability-desc"
                          value={hab.descricao}
                          onChange={(e) => {
                            const descricao = e.target.value
                            patch((p) => ({
                              ...p,
                              abilityCards: (p.abilityCards || []).map((h) =>
                                h.id === hab.id ? { ...h, descricao } : h
                              )
                            }))
                          }}
                          rows={3}
                        />
                      </article>
                    ))}
                  </div>
                  <details className="cs-ability-notes">
                    <summary>Notas livres</summary>
                    <textarea
                      className="cs-textarea"
                      placeholder="Anotações extras…"
                      value={sheet.habilidades}
                      onChange={(e) => patch({ habilidades: e.target.value })}
                    />
                  </details>
                </div>
              )}
              {tab === 'rituais' && (
                <div className="cs-ritual-panel">
                  <div className="cs-ritual-dt" title="DT = 10 + Presença + Ocultismo">
                    <div className="cs-ritual-dt-value">
                      <strong>{ritualDt.total}</strong>
                      <span>DT DE RITUAIS</span>
                    </div>
                    <div className="cs-ritual-dt-breakdown">
                      <span>10</span>
                      <span>+</span>
                      <span title="Presença">{ritualDt.pre}</span>
                      <span>+</span>
                      <span title="Ocultismo">{ritualDt.ocultismo}</span>
                      <span>+</span>
                      <input
                        type="number"
                        className="cs-underline-input"
                        title="Outros"
                        aria-label="Outros na DT de rituais"
                        value={sheet.rituaisDtOutros ?? 0}
                        onChange={(e) =>
                          patch({ rituaisDtOutros: Number(e.target.value) || 0 })
                        }
                      />
                    </div>
                  </div>
                  <div className="cs-ability-toolbar">
                    <button
                      type="button"
                      className="cs-primary-btn"
                      onClick={() => setRitualPickerOpen(true)}
                    >
                      + Adicionar Ritual
                    </button>
                    <button
                      type="button"
                      className="cs-ghost-btn"
                      onClick={() =>
                        patch((p) => ({
                          ...p,
                          ritualCards: [
                            ...(p.ritualCards || []),
                            createRitualCard()
                          ]
                        }))
                      }
                    >
                      Novo Ritual
                    </button>
                  </div>
                  <RitualPicker
                    open={ritualPickerOpen}
                    onClose={() => setRitualPickerOpen(false)}
                    ownedIds={(sheet.ritualCards || [])
                      .map((r) => r.catalogId)
                      .filter(Boolean)}
                    onAdd={(ritual) => {
                      const pe = ritual.pe ?? ritualPeCost(ritual.circle) ?? 1
                      patch((p) => ({
                        ...p,
                        ritualCards: [
                          ...(p.ritualCards || []),
                          createRitualCard({
                            catalogId: ritual.id,
                            nome: ritual.name,
                            elemento: ritual.element || '',
                            circulo: ritual.circle || 1,
                            pe,
                            descricao: [
                              [
                                ritual.execucao && `Execução: ${ritual.execucao}`,
                                ritual.alcance && `Alcance: ${ritual.alcance}`,
                                ritual.alvo && `Alvo: ${ritual.alvo}`,
                                ritual.duracao && `Duração: ${ritual.duracao}`,
                                ritual.resistencia && `Resistência: ${ritual.resistencia}`
                              ]
                                .filter(Boolean)
                                .join(' · '),
                              ritual.description,
                              ritual.trueForm
                            ]
                              .filter(Boolean)
                              .join('\n\n')
                          })
                        ]
                      }))
                    }}
                  />
                  <div className="cs-ability-list">
                    {(sheet.ritualCards || []).length === 0 && (
                      <p className="cs-empty">Nenhum ritual. Adicione do catálogo ou crie um.</p>
                    )}
                    {(sheet.ritualCards || []).map((rit) => {
                      const peCost = Number(rit.pe) || ritualPeCost(rit.circulo) || 1
                      return (
                        <article key={rit.id} className="cs-ability-card cs-ritual-card">
                          <div className="cs-ability-top">
                            <input
                              className="cs-ability-name"
                              value={rit.nome}
                              onChange={(e) => {
                                const nome = e.target.value
                                patch((p) => ({
                                  ...p,
                                  ritualCards: (p.ritualCards || []).map((r) =>
                                    r.id === rit.id ? { ...r, nome } : r
                                  )
                                }))
                              }}
                            />
                            <span className="cs-ability-source">
                              {[rit.elemento, rit.circulo ? `${rit.circulo}º` : '', `${peCost} PE`]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                            <button
                              type="button"
                              className="cs-ghost-btn"
                              title="Conjurar (gasta PE + Ocultismo)"
                              onClick={() => {
                                const pe = Number(sheet.vitals?.esforco?.current) || 0
                                if (pe < peCost) {
                                  setLastRoll({
                                    expr: rit.nome,
                                    detail: 'PE insuficiente',
                                    ok: false,
                                    total: 0
                                  })
                                  return
                                }
                                patch({
                                  vitals: {
                                    ...sheet.vitals,
                                    esforco: {
                                      ...sheet.vitals.esforco,
                                      current: pe - peCost
                                    }
                                  }
                                })
                                const check = rollSkillCheck(sheet, 'ocultismo')
                                const dt = ritualDt.total
                                const ok = check.ok && check.total >= dt
                                setLastRoll({
                                  expr: `${rit.nome} vs DT ${dt}`,
                                  detail: `${check.detail || ''} · ${ok ? 'sucesso' : 'falha'} (−${peCost} PE)`,
                                  ok,
                                  total: check.total
                                })
                              }}
                            >
                              Conjurar
                            </button>
                            <button
                              type="button"
                              className="cs-icon-btn cs-icon-btn--danger"
                              title="Remover"
                              onClick={() =>
                                patch((p) => ({
                                  ...p,
                                  ritualCards: (p.ritualCards || []).filter((r) => r.id !== rit.id)
                                }))
                              }
                            >
                              ×
                            </button>
                          </div>
                          <div className="cs-ritual-meta">
                            <label>
                              Círculo
                              <input
                                type="number"
                                min={1}
                                max={4}
                                value={rit.circulo ?? 1}
                                onChange={(e) => {
                                  const circulo = Math.max(1, Math.min(4, Number(e.target.value) || 1))
                                  const pe = ritualPeCost(circulo) ?? rit.pe
                                  patch((p) => ({
                                    ...p,
                                    ritualCards: (p.ritualCards || []).map((r) =>
                                      r.id === rit.id ? { ...r, circulo, pe } : r
                                    )
                                  }))
                                }}
                              />
                            </label>
                            <label>
                              PE
                              <input
                                type="number"
                                min={0}
                                value={rit.pe ?? peCost}
                                onChange={(e) => {
                                  const pe = Number(e.target.value) || 0
                                  patch((p) => ({
                                    ...p,
                                    ritualCards: (p.ritualCards || []).map((r) =>
                                      r.id === rit.id ? { ...r, pe } : r
                                    )
                                  }))
                                }}
                              />
                            </label>
                            <label>
                              Elemento
                              <input
                                value={rit.elemento || ''}
                                onChange={(e) => {
                                  const elemento = e.target.value
                                  patch((p) => ({
                                    ...p,
                                    ritualCards: (p.ritualCards || []).map((r) =>
                                      r.id === rit.id ? { ...r, elemento } : r
                                    )
                                  }))
                                }}
                              />
                            </label>
                          </div>
                          <textarea
                            className="cs-ability-desc"
                            value={rit.descricao}
                            onChange={(e) => {
                              const descricao = e.target.value
                              patch((p) => ({
                                ...p,
                                ritualCards: (p.ritualCards || []).map((r) =>
                                  r.id === rit.id ? { ...r, descricao } : r
                                )
                              }))
                            }}
                            rows={4}
                          />
                        </article>
                      )
                    })}
                  </div>
                  <details className="cs-ability-notes">
                    <summary>Notas livres</summary>
                    <textarea
                      className="cs-textarea"
                      placeholder="Anotações extras de rituais…"
                      value={sheet.rituais}
                      onChange={(e) => patch({ rituais: e.target.value })}
                    />
                  </details>
                </div>
              )}
              {tab === 'inventario' && (
                <div className="cs-ability-panel">
                  <div className="cs-ability-toolbar">
                    <button
                      type="button"
                      className="cs-primary-btn"
                      onClick={() => setItemPickerOpen(true)}
                    >
                      + Adicionar Itens
                    </button>
                    <button
                      type="button"
                      className="cs-ghost-btn"
                      onClick={() =>
                        patch((p) => ({
                          ...p,
                          inventoryItems: [
                            ...(p.inventoryItems || []),
                            createInventoryItem()
                          ]
                        }))
                      }
                    >
                      Personalizado
                    </button>
                  </div>
                  <ItemPicker
                    open={itemPickerOpen}
                    onClose={() => setItemPickerOpen(false)}
                    ownedIds={(sheet.inventoryItems || [])
                      .map((it) => it.catalogId)
                      .filter(Boolean)}
                    onAdd={(item) => {
                      patch((p) => ({
                        ...p,
                        inventoryItems: [
                          ...(p.inventoryItems || []),
                          createInventoryItem({
                            catalogId: item.id,
                            nome: item.name,
                            categoria: item.category || 'geral',
                            summary: item.summary || '',
                            descricao: [item.summary, item.description]
                              .filter(Boolean)
                              .join('\n\n'),
                            espacos: item.meta?.espacos ?? 1
                          })
                        ]
                      }))
                    }}
                  />
                  <div className="cs-ability-list">
                    {(sheet.inventoryItems || []).length === 0 && (
                      <p className="cs-empty">Inventário vazio. Adicione do catálogo ou crie um item.</p>
                    )}
                    {(sheet.inventoryItems || []).map((it) => (
                      <article key={it.id} className="cs-ability-card">
                        <div className="cs-ability-top">
                          <input
                            className="cs-ability-name"
                            value={it.nome}
                            onChange={(e) => {
                              const nome = e.target.value
                              patch((p) => ({
                                ...p,
                                inventoryItems: (p.inventoryItems || []).map((row) =>
                                  row.id === it.id ? { ...row, nome } : row
                                )
                              }))
                            }}
                          />
                          <span className="cs-ability-source">{it.categoria || 'geral'}</span>
                          <button
                            type="button"
                            className="cs-icon-btn cs-icon-btn--danger"
                            title="Remover"
                            onClick={() =>
                              patch((p) => ({
                                ...p,
                                inventoryItems: (p.inventoryItems || []).filter(
                                  (row) => row.id !== it.id
                                )
                              }))
                            }
                          >
                            ×
                          </button>
                        </div>
                        <div className="cs-ritual-meta">
                          <label>
                            Qtd
                            <input
                              type="number"
                              min={0}
                              value={it.quantidade ?? 1}
                              onChange={(e) => {
                                const quantidade = Math.max(0, Number(e.target.value) || 0)
                                patch((p) => ({
                                  ...p,
                                  inventoryItems: (p.inventoryItems || []).map((row) =>
                                    row.id === it.id ? { ...row, quantidade } : row
                                  )
                                }))
                              }}
                            />
                          </label>
                          <label>
                            Espaços
                            <input
                              type="number"
                              min={0}
                              value={it.espacos ?? 1}
                              onChange={(e) => {
                                const espacos = Math.max(0, Number(e.target.value) || 0)
                                patch((p) => ({
                                  ...p,
                                  inventoryItems: (p.inventoryItems || []).map((row) =>
                                    row.id === it.id ? { ...row, espacos } : row
                                  )
                                }))
                              }}
                            />
                          </label>
                        </div>
                        <textarea
                          className="cs-ability-desc"
                          value={it.descricao}
                          onChange={(e) => {
                            const descricao = e.target.value
                            patch((p) => ({
                              ...p,
                              inventoryItems: (p.inventoryItems || []).map((row) =>
                                row.id === it.id ? { ...row, descricao } : row
                              )
                            }))
                          }}
                          rows={3}
                        />
                      </article>
                    ))}
                  </div>
                  <details className="cs-ability-notes">
                    <summary>Notas livres</summary>
                    <textarea
                      className="cs-textarea"
                      placeholder="Itens, peso, anotações…"
                      value={sheet.inventario}
                      onChange={(e) => patch({ inventario: e.target.value })}
                    />
                  </details>
                </div>
              )}
              {tab === 'descricao' && (
                <textarea
                  className="cs-textarea"
                  placeholder="Aparência, personalidade, história…"
                  value={sheet.descricao}
                  onChange={(e) => patch({ descricao: e.target.value })}
                />
              )}
              {tab === 'regras' && (
                <SheetRulesPanel sheet={sheet} onOpenBook={onOpenBook} />
              )}
            </div>
          </section>
        </div>

        {lastRoll && (
          <div className={`cs-roll-toast${lastRoll.ok ? '' : ' is-bad'}`} role="status">
            <strong>{lastRoll.expr || 'Rolagem'}</strong>
            <span>{lastRoll.detail}</span>
            {Array.isArray(lastRoll.totals) && lastRoll.totals.length > 1 && (
              <em className="cs-roll-totals">[{lastRoll.totals.join(', ')}]</em>
            )}
            <button type="button" className="cs-icon-btn" onClick={() => setLastRoll(null)}>
              ×
            </button>
          </div>
        )}

        {skillHelpId && (
          <div
            className="cs-skill-help"
            role="dialog"
            aria-modal="true"
            aria-label={skillHelp?.title || 'Perícia'}
          >
            <div className="cs-skill-help__panel">
              <header className="cs-skill-help__head">
                <h3>{skillHelp?.title || SKILLS.find((s) => s.id === skillHelpId)?.name || 'Perícia'}</h3>
                <button
                  type="button"
                  className="cs-icon-btn"
                  onClick={() => setSkillHelpId(null)}
                  aria-label="Fechar"
                >
                  ×
                </button>
              </header>
              <div className="cs-skill-help__body">
                {skillHelp?.intro || skillHelp?.uses?.length ? (
                  <>
                    {skillHelp.intro ? (
                      <p className="cs-skill-help__intro">{skillHelp.intro}</p>
                    ) : null}
                    {(skillHelp.uses || []).map((use) => (
                      <p key={use.name} className="cs-skill-help__use">
                        <strong className="cs-skill-help__use-name">{use.name}</strong>{' '}
                        {use.text}
                      </p>
                    ))}
                  </>
                ) : (
                  <p className="cs-skill-help__empty">
                    Ainda não há texto de regras para esta perícia. O d20 ao lado continua
                    rolando o teste.
                  </p>
                )}
              </div>
              <footer className="cs-skill-help__foot">
                <button
                  type="button"
                  className="cs-primary-btn"
                  onClick={() => {
                    setLastRoll(rollMany(rollTimes, () => rollSkillCheck(sheet, skillHelpId)))
                  }}
                >
                  Testar {skillHelp?.title || 'perícia'} ×{rollTimes}
                </button>
              </footer>
            </div>
            <button
              type="button"
              className="cs-skill-help__backdrop"
              aria-label="Fechar"
              onClick={() => setSkillHelpId(null)}
            />
          </div>
        )}
        </div>
      </div>
    </div>
  )
}

export default CharacterSheet
