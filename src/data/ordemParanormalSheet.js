/** Ficha editável estilo C.R.I.S. — Ordem Paranormal (local). */

export const STORAGE_KEY = 'rpg-maestro-op-sheet'
/** Store multi-fichas: { activeId, sheets: { [id]: sheet } } */
export const LIBRARY_KEY = 'rpg-maestro-op-library'

export const TREINO_STEPS = [0, 5, 10, 15]

export const ATTRIBUTES = [
  { id: 'agi', label: 'AGI', name: 'Agilidade' },
  { id: 'int', label: 'INT', name: 'Intelecto' },
  { id: 'vig', label: 'VIG', name: 'Vigor' },
  { id: 'pre', label: 'PRE', name: 'Presença' },
  { id: 'for', label: 'FOR', name: 'Força' }
]

/** Ordem visual do pentágono (topo → horário), como no C.R.I.S. */
export const ATTRIBUTE_RING_ORDER = ['agi', 'int', 'vig', 'pre', 'for']

/** Marcadores C.R.I.S.: * = somente treinada · + = penalidade de carga */
export const SKILLS = [
  { id: 'acrobacia', name: 'Acrobacia', attr: 'agi', loadPenalty: true },
  { id: 'adestramento', name: 'Adestramento', attr: 'pre', trainedOnly: true },
  { id: 'artes', name: 'Artes', attr: 'pre', trainedOnly: true },
  { id: 'atletismo', name: 'Atletismo', attr: 'for' },
  { id: 'atualidades', name: 'Atualidades', attr: 'int' },
  { id: 'ciencias', name: 'Ciências', attr: 'int', trainedOnly: true },
  { id: 'crime', name: 'Crime', attr: 'agi', trainedOnly: true, loadPenalty: true },
  { id: 'diplomacia', name: 'Diplomacia', attr: 'pre' },
  { id: 'enganacao', name: 'Enganação', attr: 'pre' },
  { id: 'fortitude', name: 'Fortitude', attr: 'vig' },
  { id: 'furtividade', name: 'Furtividade', attr: 'agi', loadPenalty: true },
  { id: 'iniciativa', name: 'Iniciativa', attr: 'agi' },
  { id: 'intimidacao', name: 'Intimidação', attr: 'pre' },
  { id: 'intuicao', name: 'Intuição', attr: 'pre' },
  { id: 'investigacao', name: 'Investigação', attr: 'int' },
  { id: 'luta', name: 'Luta', attr: 'for' },
  { id: 'medicina', name: 'Medicina', attr: 'int' },
  { id: 'ocultismo', name: 'Ocultismo', attr: 'int', trainedOnly: true },
  { id: 'percepcao', name: 'Percepção', attr: 'pre' },
  { id: 'pilotagem', name: 'Pilotagem', attr: 'agi', trainedOnly: true },
  { id: 'pontaria', name: 'Pontaria', attr: 'agi' },
  { id: 'profissao', name: 'Profissão', attr: 'int', trainedOnly: true },
  { id: 'reflexos', name: 'Reflexos', attr: 'agi' },
  { id: 'religiao', name: 'Religião', attr: 'pre', trainedOnly: true },
  { id: 'sobrevivencia', name: 'Sobrevivência', attr: 'int' },
  { id: 'tatica', name: 'Tática', attr: 'int', trainedOnly: true },
  { id: 'tecnologia', name: 'Tecnologia', attr: 'int', trainedOnly: true },
  { id: 'vontade', name: 'Vontade', attr: 'pre' }
]

export function skillDisplayName(skill) {
  let name = skill.name
  if (skill.trainedOnly) name += ' *'
  if (skill.loadPenalty) name += ' +'
  return name
}

export const SHEET_TABS = [
  { id: 'combate', label: 'COMBATE' },
  { id: 'habilidades', label: 'HABILIDADES' },
  { id: 'rituais', label: 'RITUAIS' },
  { id: 'inventario', label: 'INVENTÁRIO' },
  { id: 'descricao', label: 'DESCRIÇÃO' },
  { id: 'regras', label: 'REGRAS' }
]

export function emptySkillState() {
  const skills = {}
  for (const skill of SKILLS) {
    skills[skill.id] = { treino: 0, outros: 0 }
  }
  return skills
}

/** Snap treino para 0 / 5 / 10 / 15. */
export function snapTreino(value) {
  const n = Number(value) || 0
  let best = TREINO_STEPS[0]
  let dist = Math.abs(n - best)
  for (const step of TREINO_STEPS) {
    const d = Math.abs(n - step)
    if (d < dist) {
      best = step
      dist = d
    }
  }
  return best
}

export function createAbility(partial = {}) {
  return {
    id: `hab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    nome: 'Nova habilidade',
    descricao: '',
    source: 'custom', // class | origem | custom
    ...partial
  }
}

export function createRitualCard(partial = {}) {
  return {
    id: `rit_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    catalogId: null,
    nome: 'Novo ritual',
    elemento: '',
    circulo: 1,
    pe: 1,
    descricao: '',
    ...partial
  }
}

export function createInventoryItem(partial = {}) {
  return {
    id: `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    catalogId: null,
    nome: 'Novo item',
    categoria: 'geral',
    summary: '',
    descricao: '',
    espacos: 1,
    quantidade: 1,
    ...partial
  }
}

export function createDefaultSheet() {
  return {
    version: 3,
    personagem: '',
    jogador: '',
    origem: '',
    origemId: '',
    classe: '',
    classeId: '',
    nex: 5,
    peTurno: 1,
    deslocamento: '9 m / 6 q',
    attributes: {
      agi: 1,
      int: 1,
      vig: 1,
      pre: 1,
      for: 1
    },
    vitals: {
      vida: { current: 8, max: 8 },
      sanidade: { current: 8, max: 8 },
      esforco: { current: 2, max: 2 }
    },
    defesa: {
      equip: 0,
      outros: 0,
      bloqueio: 0,
      esquivaBonus: 0
    },
    protecao: '',
    resistencias: '',
    competencias: 'Armas simples',
    skills: emptySkillState(),
    attacks: [],
    abilityCards: [],
    habilidades: '',
    ritualCards: [],
    rituais: '',
    /** Bônus extra na DT de rituais (além de 10 + PRE + Ocultismo). */
    rituaisDtOutros: 0,
    inventoryItems: [],
    inventario: '',
    descricao: '',
    /** Se true, não sobrescreve vitais ao mudar classe/NEX/atributos. */
    lockVitals: false
  }
}

export function createAttack(partial = {}) {
  return {
    id: `atk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    nome: 'Novo ataque',
    /** Perícia usada no teste de ataque (C.R.I.S.: ATAQUE). */
    ataqueSkill: 'pontaria',
    dano: '1d6',
    critico: '20',
    ...partial
  }
}

/**
 * Exemplo Acadêmico / Mundano (screenshot).
 * A UI deve passar por applyClassAndOrigin (regras) após criar.
 */
export function createExampleSheet() {
  const sheet = createDefaultSheet()
  sheet.personagem = '231'
  sheet.origemId = 'academico'
  sheet.origem = 'Acadêmico'
  sheet.classeId = 'mundano'
  sheet.classe = 'Mundano'
  sheet.nex = 0
  sheet.attributes = { agi: 1, int: 2, vig: 1, pre: 1, for: 1 }
  sheet.competencias = 'Armas simples'
  sheet.skills.ciencias = { treino: 5, outros: 0 }
  sheet.skills.investigacao = { treino: 5, outros: 0 }
  sheet.skills.ocultismo = { treino: 5, outros: 0 }
  sheet.vitals = {
    vida: { current: 9, max: 9 },
    sanidade: { current: 8, max: 8 },
    esforco: { current: 2, max: 2 }
  }
  sheet.peTurno = 1
  sheet.attacks = [
    createAttack({ nome: 'Katana', ataqueSkill: 'luta', dano: '1d10', critico: '19' })
  ]
  sheet.abilityCards = [
    createAbility({
      id: 'hab_empenho',
      nome: 'Empenho',
      source: 'class',
      descricao:
        'Você pode não ter treinamento especial, mas compensa com dedicação e esforço. Quando faz um teste de perícia, você pode gastar 1 PE para receber +2 nesse teste.'
    }),
    createAbility({
      id: 'hab_saber',
      nome: 'Saber é Poder',
      source: 'origem',
      descricao:
        'Quando faz um teste usando Intelecto, você pode gastar 2 PE para receber +5 no teste.'
    })
  ]
  sheet.habilidades = ''
  return sheet
}

/** Exemplo do tutorial: Especialista Militar NEX 5%. */
export function createTutorialExampleSheet() {
  const sheet = createDefaultSheet()
  sheet.personagem = 'Agente Tutorial'
  sheet.origemId = 'militar'
  sheet.origem = 'Militar'
  sheet.classeId = 'especialista'
  sheet.classe = 'Especialista'
  sheet.nex = 5
  sheet.attributes = { agi: 2, int: 2, vig: 1, pre: 1, for: 2 }
  sheet.competencias = 'Armas simples, armas de fogo'
  sheet.skills.pontaria = { treino: 5, outros: 0 }
  sheet.skills.fortitude = { treino: 5, outros: 0 }
  sheet.skills.reflexos = { treino: 5, outros: 0 }
  sheet.skills.vontade = { treino: 5, outros: 0 }
  sheet.skills.percepcao = { treino: 5, outros: 0 }
  sheet.skills.investigacao = { treino: 5, outros: 0 }
  sheet.skills.iniciativa = { treino: 5, outros: 0 }
  sheet.attacks = [
    createAttack({ nome: 'Fuzil de precisão', dano: '2d10', critico: '19' })
  ]
  return sheet
}

export function attrDiceLabel(attrId) {
  return String(attrId || '').toUpperCase()
}

/** Bônus fixo da perícia (treino + outros), sem o atributo. */
export function skillBonus(sheet, skillId) {
  const row = sheet?.skills?.[skillId] || {}
  return (Number(row.treino) || 0) + (Number(row.outros) || 0)
}

/** DT de rituais = 10 + Presença + Ocultismo (+ outros). */
export function computeRitualDt(sheet) {
  const pre = Number(sheet?.attributes?.pre) || 0
  const ocultismo = skillBonus(sheet, 'ocultismo')
  const outros = Number(sheet?.rituaisDtOutros) || 0
  return {
    total: 10 + pre + ocultismo + outros,
    pre,
    ocultismo,
    outros
  }
}

export function skillTotal(sheet, skillId) {
  return skillBonus(sheet, skillId)
}

/** Rolagem interna: Nd20 (melhor) ou 2d20↓ se attr ≤ 0. */
function rollAttrDice(attrVal, bonus = 0) {
  const rolls = []
  let picked = 0
  if (attrVal <= 0) {
    const a = 1 + Math.floor(Math.random() * 20)
    const b = 1 + Math.floor(Math.random() * 20)
    rolls.push(a, b)
    picked = Math.min(a, b)
  } else {
    const dice = Math.max(1, attrVal)
    for (let i = 0; i < dice; i += 1) {
      const r = 1 + Math.floor(Math.random() * 20)
      rolls.push(r)
      if (r > picked) picked = r
    }
  }
  const total = picked + bonus
  const bonusTxt = bonus ? (bonus > 0 ? `+${bonus}` : String(bonus)) : ''
  const diceLabel = attrVal <= 0 ? '2d20↓' : `${attrVal}d20`
  return { rolls, picked, total, bonusTxt, diceLabel }
}

/**
 * Teste de perícia OP: Nd20 (N = atributo), fica o maior, + bônus.
 * Atributo 0 → 2d20, fica o menor.
 */
export function rollSkillCheck(sheet, skillId) {
  const meta = SKILLS.find((s) => s.id === skillId)
  if (!meta) return { ok: false, total: 0, detail: 'Perícia inválida', kind: 'skill' }
  const attrVal = Number(sheet?.attributes?.[meta.attr]) || 0
  const bonus = skillBonus(sheet, skillId)
  const r = rollAttrDice(attrVal, bonus)
  return {
    ok: true,
    kind: 'skill',
    total: r.total,
    detail: `${r.diceLabel} [${r.rolls.join(', ')}] → ${r.picked}${r.bonusTxt} = ${r.total}`,
    rolls: r.rolls,
    expr: `${meta.name} (${r.diceLabel}${r.bonusTxt})`
  }
}

/** Teste puro de atributo (sem bônus de treino). */
export function rollAttributeCheck(sheet, attrId) {
  const meta = ATTRIBUTES.find((a) => a.id === attrId)
  if (!meta) return { ok: false, total: 0, detail: 'Atributo inválido', kind: 'attr' }
  const attrVal = Number(sheet?.attributes?.[attrId]) || 0
  const r = rollAttrDice(attrVal, 0)
  return {
    ok: true,
    kind: 'attr',
    total: r.total,
    detail: `${r.diceLabel} [${r.rolls.join(', ')}] → ${r.picked} = ${r.total}`,
    rolls: r.rolls,
    expr: `${meta.label} (${r.diceLabel})`
  }
}

/**
 * Rola a mesma coisa N vezes (perícia / atributo / dano).
 * @returns {{ ok, expr, detail, total, results: array }}
 */
export function rollMany(times, rollFn) {
  const n = Math.max(1, Math.min(20, Number(times) || 1))
  const results = []
  for (let i = 0; i < n; i += 1) {
    results.push(rollFn())
  }
  const ok = results.every((r) => r?.ok)
  const totals = results.map((r) => r.total)
  const detail =
    n === 1
      ? results[0]?.detail || '—'
      : results.map((r, i) => `#${i + 1}: ${r.detail}`).join(' · ')
  const expr =
    n === 1
      ? results[0]?.expr || 'Rolagem'
      : `${results[0]?.expr || 'Rolagem'} ×${n}`
  return {
    ok,
    kind: results[0]?.kind || 'multi',
    expr,
    detail,
    total: totals[totals.length - 1],
    totals,
    results,
    times: n
  }
}

export function computeDefesa(sheet) {
  const agi = Number(sheet?.attributes?.agi) || 0
  const equip = Number(sheet?.defesa?.equip) || 0
  const outros = Number(sheet?.defesa?.outros) || 0
  return 10 + agi + equip + outros
}

export function computeEsquiva(sheet) {
  const base = computeDefesa(sheet)
  const bonus = Number(sheet?.defesa?.esquivaBonus) || 0
  return base + bonus
}

export function clampVital(value, max) {
  const m = Math.max(0, Number(max) || 0)
  const v = Number(value)
  if (!Number.isFinite(v)) return 0
  return Math.max(0, Math.min(m, v))
}

function newSheetId() {
  return `sheet_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function sheetLabel(sheet) {
  const name = String(sheet?.personagem || '').trim()
  if (name) return name
  const cls = String(sheet?.classe || '').trim()
  if (cls) return cls
  return 'Sem nome'
}

function emptyLibrary() {
  const id = newSheetId()
  const sheet = { ...createExampleSheet(), id }
  return { activeId: id, order: [id], sheets: { [id]: sheet } }
}

/** Migra ficha única antiga → biblioteca. */
function migrateLegacySheet() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    const sheet = mergeSheet(createDefaultSheet(), parsed)
    const id = sheet.id || newSheetId()
    sheet.id = id
    return { activeId: id, order: [id], sheets: { [id]: sheet } }
  } catch {
    return null
  }
}

export function loadLibrary() {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.sheets && typeof parsed.sheets === 'object') {
        const sheets = {}
        const order = Array.isArray(parsed.order) ? [...parsed.order] : Object.keys(parsed.sheets)
        for (const id of order) {
          if (!parsed.sheets[id]) continue
          sheets[id] = mergeSheet(createDefaultSheet(), { ...parsed.sheets[id], id })
        }
        const ids = Object.keys(sheets)
        if (ids.length === 0) return emptyLibrary()
        const activeId = sheets[parsed.activeId] ? parsed.activeId : ids[0]
        const finalOrder = order.filter((id) => sheets[id])
        for (const id of ids) {
          if (!finalOrder.includes(id)) finalOrder.push(id)
        }
        return { activeId, order: finalOrder, sheets }
      }
    }
  } catch {
    /* fall through */
  }
  const migrated = migrateLegacySheet()
  if (migrated) {
    saveLibrary(migrated)
    return migrated
  }
  const lib = emptyLibrary()
  saveLibrary(lib)
  return lib
}

export function saveLibrary(library) {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(library))
    // Mantém espelho da ficha ativa na chave antiga (compat).
    const active = library?.sheets?.[library.activeId]
    if (active) localStorage.setItem(STORAGE_KEY, JSON.stringify(active))
    return true
  } catch {
    return false
  }
}

export function loadSheet() {
  const lib = loadLibrary()
  return lib.sheets[lib.activeId] || createExampleSheet()
}

export function saveSheet(sheet) {
  const lib = loadLibrary()
  const id = sheet?.id || lib.activeId
  const next = {
    ...lib,
    activeId: id,
    sheets: {
      ...lib.sheets,
      [id]: { ...sheet, id }
    }
  }
  if (!next.order.includes(id)) next.order = [...next.order, id]
  return saveLibrary(next)
}

export function listSheetSummaries(library) {
  const lib = library || loadLibrary()
  return (lib.order || []).map((id) => {
    const s = lib.sheets[id]
    return {
      id,
      label: sheetLabel(s),
      classe: s?.classe || '',
      origem: s?.origem || '',
      nex: Number(s?.nex) || 0,
      active: id === lib.activeId
    }
  })
}

export function createBlankLibrarySheet(partial = {}) {
  const id = newSheetId()
  return {
    ...createDefaultSheet(),
    id,
    personagem: partial.personagem || 'Nova ficha',
    ...partial
  }
}

export function addSheetToLibrary(library, sheet) {
  const id = sheet.id || newSheetId()
  const entry = { ...sheet, id }
  return {
    activeId: id,
    order: [...(library.order || []).filter((x) => x !== id), id],
    sheets: { ...library.sheets, [id]: entry }
  }
}

export function removeSheetFromLibrary(library, sheetId) {
  const sheets = { ...library.sheets }
  delete sheets[sheetId]
  const order = (library.order || []).filter((id) => id !== sheetId)
  if (order.length === 0) {
    return emptyLibrary()
  }
  const activeId = library.activeId === sheetId ? order[0] : library.activeId
  return { activeId, order, sheets }
}

export function duplicateSheetInLibrary(library, sheetId) {
  const src = library.sheets[sheetId]
  if (!src) return library
  const copy = {
    ...mergeSheet(createDefaultSheet(), src),
    id: newSheetId(),
    personagem: `${sheetLabel(src)} (cópia)`
  }
  return addSheetToLibrary(library, copy)
}

/** Exporta biblioteca (ou uma ficha) como JSON baixável. */
export function exportLibraryJson(library = null, sheetId = null) {
  const lib = library || loadLibrary()
  const payload = sheetId
    ? {
        version: 1,
        type: 'rpg-maestro-op-sheet',
        exportedAt: new Date().toISOString(),
        sheet: lib.sheets[sheetId] || null
      }
    : {
        version: 1,
        type: 'rpg-maestro-op-library',
        exportedAt: new Date().toISOString(),
        library: lib
      }
  return JSON.stringify(payload, null, 2)
}

export function downloadLibraryJson(library = null, sheetId = null) {
  const json = exportLibraryJson(library, sheetId)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = sheetId
    ? `ficha-${sheetId}.json`
    : `biblioteca-op-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/** Importa JSON de ficha ou biblioteca; mescla na lib atual. */
export function importLibraryJson(raw, library = null) {
  const lib = library || loadLibrary()
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!data || typeof data !== 'object') throw new Error('JSON inválido')

  if (data.type === 'rpg-maestro-op-sheet' && data.sheet) {
    const sheet = { ...data.sheet, id: data.sheet.id || newSheetId() }
    return addSheetToLibrary(lib, sheet)
  }

  if (data.type === 'rpg-maestro-op-library' && data.library) {
    const incoming = data.library
    let next = { ...lib }
    for (const id of incoming.order || Object.keys(incoming.sheets || {})) {
      const sheet = incoming.sheets?.[id]
      if (!sheet) continue
      const entry = { ...sheet, id: sheet.id || newSheetId() }
      next = addSheetToLibrary(next, entry)
    }
    return next
  }

  // ficha crua
  if (data.attributes || data.vitals) {
    return addSheetToLibrary(lib, { ...data, id: data.id || newSheetId() })
  }

  throw new Error('Formato de importação não reconhecido')
}

/** Catálogo leve de rituais (nome, círculo, PE, DT base). */
export const RITUAL_CATALOG = [
  { id: 'conhecido', name: 'Conhecido', circulo: 1, pe: 1, dtBonus: 0 },
  { id: 'espirais-da-perdição', name: 'Espirais da Perdição', circulo: 1, pe: 1, dtBonus: 0 },
  { id: 'terceiro-olho', name: 'Terceiro Olho', circulo: 1, pe: 1, dtBonus: 0 },
  { id: 'ciclo-vital', name: 'Ciclo Vital', circulo: 2, pe: 2, dtBonus: 0 },
  { id: 'invadir-mente', name: 'Invadir Mente', circulo: 2, pe: 2, dtBonus: 0 },
  { id: 'portal', name: 'Portal', circulo: 3, pe: 3, dtBonus: 0 },
  { id: 'amaldicoar', name: 'Amaldiçoar', circulo: 2, pe: 2, dtBonus: 0 },
  { id: 'descarnar', name: 'Descarnar', circulo: 3, pe: 3, dtBonus: 0 }
]

function mergeSheet(base, patch) {
  if (!patch || typeof patch !== 'object') return base
  const next = {
    ...base,
    ...patch,
    origemId: patch.origemId ?? base.origemId ?? '',
    classeId: patch.classeId ?? base.classeId ?? '',
    jogador: patch.jogador ?? base.jogador ?? '',
    lockVitals: Boolean(patch.lockVitals ?? base.lockVitals),
    attributes: { ...base.attributes, ...(patch.attributes || {}) },
    vitals: {
      vida: { ...base.vitals.vida, ...(patch.vitals?.vida || {}) },
      sanidade: { ...base.vitals.sanidade, ...(patch.vitals?.sanidade || {}) },
      esforco: { ...base.vitals.esforco, ...(patch.vitals?.esforco || {}) }
    },
    defesa: { ...base.defesa, ...(patch.defesa || {}) },
    skills: { ...base.skills, ...(patch.skills || {}) },
    attacks: Array.isArray(patch.attacks) ? patch.attacks : base.attacks,
    abilityCards: Array.isArray(patch.abilityCards)
      ? patch.abilityCards
      : base.abilityCards || [],
    ritualCards: Array.isArray(patch.ritualCards)
      ? patch.ritualCards
      : base.ritualCards || [],
    inventoryItems: Array.isArray(patch.inventoryItems)
      ? patch.inventoryItems
      : base.inventoryItems || []
  }
  for (const skill of SKILLS) {
    const merged = {
      treino: 0,
      outros: 0,
      ...(base.skills[skill.id] || {}),
      ...(patch.skills?.[skill.id] || {})
    }
    merged.treino = snapTreino(merged.treino)
    next.skills[skill.id] = merged
  }
  return next
}

/** dN / NdN simples (só para feedback local). */
export function rollDiceExpression(expr) {
  const text = String(expr || '').trim().toLowerCase().replace(/\s+/g, '')
  if (!text) return { ok: false, total: 0, detail: '—' }
  const match = text.match(/^(\d*)d(\d+)([+-]\d+)?$/)
  if (!match) {
    const flat = Number(text)
    if (Number.isFinite(flat)) return { ok: true, total: flat, detail: String(flat) }
    return { ok: false, total: 0, detail: 'Expressão inválida' }
  }
  const count = match[1] ? Math.min(40, Math.max(1, Number(match[1]))) : 1
  const sides = Math.min(1000, Math.max(2, Number(match[2])))
  const mod = match[3] ? Number(match[3]) : 0
  const rolls = []
  let sum = 0
  for (let i = 0; i < count; i += 1) {
    const r = 1 + Math.floor(Math.random() * sides)
    rolls.push(r)
    sum += r
  }
  const total = sum + mod
  const detail = `${rolls.join('+')}${mod ? (mod > 0 ? `+${mod}` : String(mod)) : ''} = ${total}`
  return { ok: true, total, detail, rolls }
}
