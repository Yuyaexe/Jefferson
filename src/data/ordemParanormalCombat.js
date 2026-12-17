/** Combate local — várias fichas / NPCs juntos (iniciativa + turnos). */

import {
  loadLibrary,
  saveLibrary,
  sheetLabel,
  rollSkillCheck
} from './ordemParanormalSheet'

export const COMBAT_KEY = 'rpg-maestro-op-combat'

function uid(prefix = 'cbt') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function emptyCombat() {
  return {
    id: uid('enc'),
    active: false,
    round: 1,
    turnIndex: 0,
    combatants: [],
    log: []
  }
}

export function loadCombat() {
  try {
    const raw = localStorage.getItem(COMBAT_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        return {
          ...emptyCombat(),
          ...parsed,
          combatants: Array.isArray(parsed.combatants) ? parsed.combatants : [],
          log: Array.isArray(parsed.log) ? parsed.log.slice(-40) : []
        }
      }
    }
  } catch {
    /* ignore */
  }
  return emptyCombat()
}

export function saveCombat(combat) {
  try {
    localStorage.setItem(COMBAT_KEY, JSON.stringify(combat))
    return true
  } catch {
    return false
  }
}

function vitalsFromSheet(sheet) {
  return {
    vida: {
      current: Number(sheet?.vitals?.vida?.current) || 0,
      max: Number(sheet?.vitals?.vida?.max) || 0
    },
    sanidade: {
      current: Number(sheet?.vitals?.sanidade?.current) || 0,
      max: Number(sheet?.vitals?.sanidade?.max) || 0
    },
    esforco: {
      current: Number(sheet?.vitals?.esforco?.current) || 0,
      max: Number(sheet?.vitals?.esforco?.max) || 0
    }
  }
}

export function combatantFromSheet(sheet) {
  const v = vitalsFromSheet(sheet)
  return {
    id: uid('cb'),
    kind: 'sheet',
    sheetId: sheet.id,
    name: sheetLabel(sheet),
    classe: sheet.classe || '',
    nex: Number(sheet.nex) || 0,
    initiative: 0,
    initiativeDetail: '',
    ...v,
    notes: '',
    conditions: '',
    conditionList: []
  }
}

export function combatantNpc({
  name = 'Inimigo',
  vidaMax = 20,
  sanMax = 0,
  peMax = 0
} = {}) {
  return {
    id: uid('npc'),
    kind: 'npc',
    sheetId: null,
    name: String(name || 'Inimigo').trim() || 'Inimigo',
    classe: 'NPC',
    nex: 0,
    initiative: 0,
    initiativeDetail: '',
    vida: { current: vidaMax, max: vidaMax },
    sanidade: { current: sanMax, max: sanMax },
    esforco: { current: peMax, max: peMax },
    notes: '',
    conditions: '',
    conditionList: []
  }
}

export const CONDITION_PRESETS = [
  'Sangrando',
  'Atordoado',
  'Caído',
  'Agarrado',
  'Cego',
  'Surdo',
  'Amedrontado',
  'Inconsciente'
]

export function toggleCondition(combatant, label) {
  const list = Array.isArray(combatant.conditionList)
    ? [...combatant.conditionList]
    : String(combatant.conditions || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
  const idx = list.indexOf(label)
  if (idx >= 0) list.splice(idx, 1)
  else list.push(label)
  return {
    ...combatant,
    conditionList: list,
    conditions: list.join(', ')
  }
}

/** Gasta PE; retorna combatente atualizado ou null se insuficiente. */
export function spendPe(combatant, amount = 1) {
  const cost = Math.max(0, Number(amount) || 0)
  const cur = Number(combatant?.esforco?.current) || 0
  if (cur < cost) return null
  return {
    ...combatant,
    esforco: {
      ...combatant.esforco,
      current: cur - cost
    }
  }
}

/** No início do turno: recupera PE por turno (NEX/classe simplificado). */
export function refreshPeOnTurn(combatant, peTurno = 1) {
  const gain = Math.max(0, Number(peTurno) || 0)
  const max = Number(combatant?.esforco?.max) || 0
  const cur = Number(combatant?.esforco?.current) || 0
  return {
    ...combatant,
    esforco: {
      ...combatant.esforco,
      current: Math.min(max, cur + gain)
    }
  }
}

function parseDamageExpr(expr) {
  const cleaned = String(expr || '1d4').replace(/\s+/g, '').toLowerCase()
  const m = cleaned.match(/^(\d*)d(\d+)([+-]\d+)?$/)
  if (!m) return { total: Number(cleaned) || 0, detail: cleaned }
  const count = Math.min(20, Math.max(1, Number(m[1] || 1)))
  const sides = Math.max(2, Number(m[2] || 4))
  const mod = Number(m[3] || 0)
  const rolls = []
  let sum = 0
  for (let i = 0; i < count; i++) {
    const r = 1 + Math.floor(Math.random() * sides)
    rolls.push(r)
    sum += r
  }
  return { total: sum + mod, detail: `${rolls.join('+')}${mod ? (mod > 0 ? `+${mod}` : mod) : ''}` }
}

/** Rola ataque da ficha (1ª arma) + dano. */
export function rollAttackFromSheet(combatant, library) {
  if (combatant.kind !== 'sheet' || !combatant.sheetId) {
    const hit = 1 + Math.floor(Math.random() * 20)
    const dmg = parseDamageExpr('1d8')
    return {
      hit,
      hitDetail: `1d20 → ${hit}`,
      damage: dmg.total,
      damageDetail: dmg.detail,
      attackName: 'Ataque'
    }
  }
  const lib = library || loadLibrary()
  const sheet = lib.sheets[combatant.sheetId]
  const attack = sheet?.attacks?.[0]
  const skillId = attack?.pericia || 'luta'
  const hitRoll = sheet ? rollSkillCheck(sheet, skillId) : { ok: false, total: 0, detail: '' }
  const dmg = parseDamageExpr(attack?.dano || '1d8')
  return {
    hit: hitRoll.ok ? hitRoll.total : 0,
    hitDetail: hitRoll.detail || '',
    damage: dmg.total,
    damageDetail: dmg.detail,
    attackName: attack?.nome || 'Ataque'
  }
}

/** Atualiza vitais do combatente a partir da biblioteca (fichas linkadas). */
export function syncCombatantsFromLibrary(combat, library) {
  const lib = library || loadLibrary()
  return {
    ...combat,
    combatants: (combat.combatants || []).map((c) => {
      if (c.kind !== 'sheet' || !c.sheetId || !lib.sheets[c.sheetId]) return c
      const sheet = lib.sheets[c.sheetId]
      return {
        ...c,
        name: sheetLabel(sheet),
        classe: sheet.classe || c.classe,
        nex: Number(sheet.nex) || 0,
        ...vitalsFromSheet(sheet)
      }
    })
  }
}

/** Grava vitais do combatente de volta na ficha da biblioteca. */
export function pushCombatantVitalsToLibrary(combatant) {
  if (!combatant?.sheetId || combatant.kind !== 'sheet') return loadLibrary()
  const lib = loadLibrary()
  const sheet = lib.sheets[combatant.sheetId]
  if (!sheet) return lib
  const nextSheet = {
    ...sheet,
    vitals: {
      vida: { ...sheet.vitals.vida, ...combatant.vida },
      sanidade: { ...sheet.vitals.sanidade, ...combatant.sanidade },
      esforco: { ...sheet.vitals.esforco, ...combatant.esforco }
    }
  }
  const next = {
    ...lib,
    sheets: { ...lib.sheets, [combatant.sheetId]: nextSheet }
  }
  saveLibrary(next)
  return next
}

export function sortByInitiative(combatants) {
  return [...combatants].sort((a, b) => {
    const di = (Number(b.initiative) || 0) - (Number(a.initiative) || 0)
    if (di !== 0) return di
    return String(a.name).localeCompare(String(b.name), 'pt-BR')
  })
}

export function rollInitiativeForCombatant(combatant, library) {
  if (combatant.kind === 'sheet' && combatant.sheetId) {
    const lib = library || loadLibrary()
    const sheet = lib.sheets[combatant.sheetId]
    if (sheet) {
      const r = rollSkillCheck(sheet, 'iniciativa')
      return {
        ...combatant,
        initiative: r.ok ? r.total : 0,
        initiativeDetail: r.ok ? r.detail : ''
      }
    }
  }
  // NPC: 1d20 simples
  const roll = 1 + Math.floor(Math.random() * 20)
  return {
    ...combatant,
    initiative: roll,
    initiativeDetail: `1d20 → ${roll}`
  }
}

export function addLog(combat, text) {
  const entry = { t: Date.now(), text: String(text || '') }
  return {
    ...combat,
    log: [...(combat.log || []), entry].slice(-40)
  }
}

export function advanceTurn(combat, { peTurnoById = {} } = {}) {
  const n = combat.combatants?.length || 0
  if (n === 0) return combat
  let turnIndex = (Number(combat.turnIndex) || 0) + 1
  let round = Number(combat.round) || 1
  if (turnIndex >= n) {
    turnIndex = 0
    round += 1
  }
  let combatants = [...(combat.combatants || [])]
  const current = combatants[turnIndex]
  if (current) {
    const peGain =
      peTurnoById[current.id] ??
      (current.kind === 'sheet' ? Math.max(1, Math.ceil((Number(current.nex) || 0) / 20) || 1) : 0)
    if (peGain > 0) {
      combatants[turnIndex] = refreshPeOnTurn(current, peGain)
    }
  }
  return addLog(
    { ...combat, combatants, turnIndex, round },
    `Rodada ${round} — turno de ${current?.name || '?'}`
  )
}
