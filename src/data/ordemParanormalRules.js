/**
 * Regras de criação / progressão Ordem Paranormal (livro básico),
 * alinhadas ao fluxo do tutorial C.R.I.S. (classe → atributos → origem → NEX).
 */

import { SKILLS, createAbility, emptySkillState, snapTreino } from './ordemParanormalSheet'

/** Passos de NEX usados no tutorial (5 em 5). */
export const NEX_STEPS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 99]

/**
 * Classes. Vitais: base + VIG/PRE; a cada +5% NEX (a partir de 5%) soma o ganho.
 * Perícias de classe: orçamento = skillBase + INT (origem soma +2).
 */
export const CLASSES = [
  {
    id: 'mundano',
    name: 'Mundano',
    skillBase: 0,
    fixedSkills: [],
    peTurnoBase: 1,
    /** PV / PE / SAN em NEX 0–4% (sem classe plena). */
    vitalsAt0: { pv: 8, pe: 2, san: 8 },
    base: { pv: 8, pe: 2, san: 8 },
    perNex: { pv: 0, pe: 0, san: 0 },
    note: 'Sem exposição — vitais baixos.',
    ability: {
      nome: 'Empenho',
      descricao:
        'Você pode não ter treinamento especial, mas compensa com dedicação e esforço. Quando faz um teste de perícia, você pode gastar 1 PE para receber +2 nesse teste.'
    }
  },
  {
    id: 'combatente',
    name: 'Combatente',
    skillBase: 1,
    fixedSkills: ['luta', 'pontaria', 'reflexos', 'fortitude'],
    peTurnoBase: 1,
    base: { pv: 20, pe: 2, san: 12 },
    perNex: { pv: 4, pe: 2, san: 3 },
    note: 'Foco em combate. Perícias: 1 + INT (+ origem).',
    ability: {
      nome: 'Ataque Especial',
      descricao:
        'Quando faz um ataque, você pode gastar 2 PE para receber +5 no teste de ataque ou +1d6 no dano.'
    }
  },
  {
    id: 'especialista',
    name: 'Especialista',
    skillBase: 5,
    fixedSkills: [],
    peTurnoBase: 1,
    base: { pv: 16, pe: 3, san: 16 },
    perNex: { pv: 3, pe: 3, san: 4 },
    note: 'Mais perícias. Orçamento: 5 + INT (+ origem).',
    ability: {
      nome: 'Eclético / Perito',
      descricao:
        'Escolha Eclético ou Perito (veja o livro). Especialista ganha ferramentas de perícia conforme a progressão de NEX.'
    }
  },
  {
    id: 'ocultista',
    name: 'Ocultista',
    skillBase: 3,
    fixedSkills: ['ocultismo'],
    peTurnoBase: 1,
    base: { pv: 12, pe: 4, san: 20 },
    perNex: { pv: 2, pe: 4, san: 5 },
    note: 'Rituais e SAN alta. Perícias: 3 + INT (+ origem).',
    ability: {
      nome: 'Escolhido',
      descricao:
        'Você pode lançar rituais. Veja o livro para círculos, PE e DT conforme o NEX.'
    }
  }
]

/** Origens comuns (2 perícias treinadas + habilidade). */
export const ORIGINS = [
  {
    id: 'academico',
    name: 'Acadêmico',
    skills: ['ciencias', 'investigacao'],
    ability:
      'Saber é Poder — Quando faz um teste usando Intelecto, você pode gastar 2 PE para receber +5 no teste.'
  },
  {
    id: 'militar',
    name: 'Militar',
    skills: ['pontaria', 'fortitude'],
    ability: 'Parabelo — Você recebe +2 em rolagens de dano com armas de fogo.'
  },
  {
    id: 'agente_saude',
    name: 'Agente de Saúde',
    skills: ['medicina', 'percepcao'],
    ability:
      'Técnicas Medicinais — Quando usa a ação primeiro socorro, você pode gastar 2 PE para curar 1d8+INT PV adicionais.'
  },
  {
    id: 'atleta',
    name: 'Atleta',
    skills: ['acrobacia', 'atletismo'],
    ability: '110% — Quando faz um teste de Força ou Agilidade, pode gastar 2 PE para receber +5 no teste.'
  },
  {
    id: 'criminoso',
    name: 'Criminoso',
    skills: ['crime', 'furtividade'],
    ability: 'O Crime Compensa — Você recebe +5 em testes de Crime e Furtividade.'
  },
  {
    id: 'cultista',
    name: 'Cultista',
    skills: ['ocultismo', 'religiao'],
    ability:
      'Aparatoso — Você pode usar Ocultismo no lugar de qualquer perícia baseada em Presença (exceto Luta e Pontaria).'
  },
  {
    id: 'investigador',
    name: 'Investigador',
    skills: ['investigacao', 'percepcao'],
    ability:
      'Olho Clínico — Quando faz um teste de Investigação ou Percepção, pode gastar 2 PE para receber +5.'
  },
  {
    id: 'ti',
    name: 'T.I.',
    skills: ['tecnologia', 'investigacao'],
    ability:
      'Hacker — Você recebe +5 em testes de Tecnologia. Pode gastar 2 PE para usar Tecnologia no lugar de outra perícia de Intelecto.'
  },
  {
    id: 'trabalhador',
    name: 'Trabalhador',
    skills: ['fortitude', 'profissao'],
    ability: 'Vigoria — Você recebe +5 em testes de Fortitude e +5 de PV (já refletir manualmente se quiser).'
  },
  {
    id: 'artista',
    name: 'Artista',
    skills: ['artes', 'enganacao'],
    ability:
      'Magnum Opus — Quando faz um teste de Artes ou Enganação, pode gastar 2 PE para receber +5.'
  }
]

export function getClass(idOrName) {
  const key = String(idOrName || '').trim().toLowerCase()
  return (
    CLASSES.find((c) => c.id === key || c.name.toLowerCase() === key) || null
  )
}

export function getOrigin(idOrName) {
  const key = String(idOrName || '').trim().toLowerCase()
  return (
    ORIGINS.find((o) => o.id === key || o.name.toLowerCase() === key) || null
  )
}

/** Quantos “degraus” de +5% NEX (a partir de 5%). NEX 5 = 1, 10 = 2… */
export function nexTiers(nex) {
  const n = Math.max(0, Math.min(99, Number(nex) || 0))
  if (n < 5) return 0
  return Math.floor(n / 5)
}

/** Pontos extras de atributo além dos 4 iniciais (+1 a cada 20% NEX). */
export function attributeBonusFromNex(nex) {
  return Math.floor(Math.max(0, Number(nex) || 0) / 20)
}

export function attributePointBudget(nex) {
  return 4 + attributeBonusFromNex(nex)
}

/** Máximo por atributo conforme NEX (criação ≤3). */
export function maxAttributeForNex(nex) {
  const n = Number(nex) || 0
  if (n >= 65) return 5
  if (n >= 35) return 4
  return 3
}

/**
 * Pontos gastos: cada atributo começa em 1.
 * Valor 0 conta como −1 (ganha 1 ponto). Valor >1 gasta (valor−1).
 */
export function attributePointsSpent(attributes = {}) {
  let spent = 0
  for (const id of ['agi', 'int', 'vig', 'pre', 'for']) {
    const v = Number(attributes[id])
    const val = Number.isFinite(v) ? v : 1
    if (val <= 0) spent -= 1
    else spent += val - 1
  }
  return spent
}

export function attributePointsRemaining(sheet) {
  return attributePointBudget(sheet?.nex) - attributePointsSpent(sheet?.attributes)
}

/** Orçamento de perícias treinadas (treino ≥ 5). */
export function skillTrainingBudget(sheet) {
  const cls = getClass(sheet?.classeId || sheet?.classe)
  const int = Number(sheet?.attributes?.int) || 0
  const originBonus = getOrigin(sheet?.origemId || sheet?.origem) ? 2 : 0
  if (!cls || cls.id === 'mundano') return originBonus
  return cls.skillBase + Math.max(0, int) + originBonus
}

export function countTrainedSkills(sheet) {
  const skills = sheet?.skills || {}
  let n = 0
  for (const skill of SKILLS) {
    if ((Number(skills[skill.id]?.treino) || 0) >= 5) n += 1
  }
  return n
}

/**
 * PV / PE / SAN máximos.
 * Fórmulas do livro (classe plena a partir de NEX 5%; Mundano usa vitalsAt0).
 */
export function computeMaxVitals(sheet) {
  const cls = getClass(sheet?.classeId || sheet?.classe)
  const vig = Number(sheet?.attributes?.vig) || 0
  const pre = Number(sheet?.attributes?.pre) || 0
  const nex = Number(sheet?.nex) || 0
  const tiers = nexTiers(nex)

  if (!cls || cls.id === 'mundano') {
    const base = cls?.vitalsAt0 || { pv: 8, pe: 2, san: 8 }
    return {
      vida: Math.max(1, base.pv + vig),
      esforco: Math.max(1, base.pe + pre),
      sanidade: Math.max(1, base.san)
    }
  }

  const pv = cls.base.pv + vig + tiers * (cls.perNex.pv + vig)
  const pe = cls.base.pe + pre + tiers * (cls.perNex.pe + pre)
  const san = cls.base.san + tiers * cls.perNex.san

  return {
    vida: Math.max(1, pv),
    esforco: Math.max(1, pe),
    sanidade: Math.max(1, san)
  }
}

export function computePeTurno(sheet) {
  const cls = getClass(sheet?.classeId || sheet?.classe)
  const pre = Number(sheet?.attributes?.pre) || 0
  const nex = Number(sheet?.nex) || 0
  const base = cls?.peTurnoBase ?? 1
  // Progressão leve com NEX (editável na ficha).
  return Math.max(1, base + Math.floor(nex / 25) + Math.max(0, pre - 1))
}

/**
 * Aplica classe + origem: nomes, perícias fixas/origem, vitais, PE/turno, texto de habilidade.
 * Preserva treino > 5 do jogador; remove grants antigos que ficaram só em 5.
 */
export function applyClassAndOrigin(sheet, { classeId, origemId, preserveCurrentVitals = false } = {}) {
  const next = {
    ...sheet,
    skills: { ...emptySkillState(), ...(sheet.skills || {}) }
  }

  const prevCls = getClass(sheet.classeId || sheet.classe)
  const prevOri = getOrigin(sheet.origemId || sheet.origem)
  const cls = classeId != null ? getClass(classeId) : getClass(sheet.classeId || sheet.classe)
  const ori = origemId != null ? getOrigin(origemId) : getOrigin(sheet.origemId || sheet.origem)

  if (classeId != null) {
    next.classeId = cls?.id || ''
    next.classe = cls?.name || ''
  }
  if (origemId != null) {
    next.origemId = ori?.id || ''
    next.origem = ori?.name || ''
  }

  const oldGrant = new Set([
    ...(prevCls?.fixedSkills || []),
    ...(prevOri?.skills || [])
  ])
  const newGrant = new Set([...(cls?.fixedSkills || []), ...(ori?.skills || [])])

  for (const id of oldGrant) {
    if (newGrant.has(id)) continue
    const row = next.skills[id]
    if (!row) continue
    if (snapTreino(row.treino) === 5) {
      next.skills[id] = { ...row, treino: 0 }
    }
  }

  for (const id of newGrant) {
    const row = next.skills[id] || { treino: 0, outros: 0 }
    const treino = snapTreino(row.treino)
    next.skills[id] = {
      ...row,
      treino: treino < 5 ? 5 : treino
    }
  }

  // Cards de habilidade (estilo C.R.I.S.): preserva custom, troca class/origem
  const customCards = (Array.isArray(sheet.abilityCards) ? sheet.abilityCards : []).filter(
    (c) => c?.source === 'custom' || (!c?.source && c?.nome)
  )
  const synced = []
  if (cls?.ability) {
    synced.push(
      createAbility({
        id: `class_${cls.id}`,
        nome: cls.ability.nome,
        descricao: cls.ability.descricao,
        source: 'class'
      })
    )
  }
  if (ori?.ability) {
    const abilityText = String(ori.ability)
    const dash = abilityText.indexOf('—')
    const nome = dash > 0 ? abilityText.slice(0, dash).trim() : `Origem: ${ori.name}`
    const descricao = dash > 0 ? abilityText.slice(dash + 1).trim() : abilityText
    synced.push(
      createAbility({
        id: `origem_${ori.id}`,
        nome,
        descricao,
        source: 'origem'
      })
    )
  }
  next.abilityCards = [...synced, ...customCards.filter((c) => c.source === 'custom')]

  const maxV = computeMaxVitals(next)
  if (preserveCurrentVitals) {
    next.vitals = {
      vida: {
        current: Math.min(sheet.vitals?.vida?.current ?? maxV.vida, maxV.vida),
        max: maxV.vida
      },
      sanidade: {
        current: Math.min(sheet.vitals?.sanidade?.current ?? maxV.sanidade, maxV.sanidade),
        max: maxV.sanidade
      },
      esforco: {
        current: Math.min(sheet.vitals?.esforco?.current ?? maxV.esforco, maxV.esforco),
        max: maxV.esforco
      }
    }
  } else {
    next.vitals = {
      vida: { current: maxV.vida, max: maxV.vida },
      sanidade: { current: maxV.sanidade, max: maxV.sanidade },
      esforco: { current: maxV.esforco, max: maxV.esforco }
    }
  }

  next.peTurno = computePeTurno(next)

  // Esquiva / bloqueio a partir de Reflexos / Fortitude treinados
  const refBonus =
    (Number(next.skills.reflexos?.treino) || 0) + (Number(next.skills.reflexos?.outros) || 0)
  const forBonus =
    (Number(next.skills.fortitude?.treino) || 0) + (Number(next.skills.fortitude?.outros) || 0)
  next.defesa = {
    ...(next.defesa || {}),
    esquivaBonus: (Number(next.skills.reflexos?.treino) || 0) >= 5 ? refBonus : 0,
    bloqueio: (Number(next.skills.fortitude?.treino) || 0) >= 5 ? forBonus : 0
  }

  return next
}

/** Recalcula só vitais + PE/turno + defesa derivada (sem resetar HP atual acima do máx). */
export function refreshDerivedStats(sheet) {
  return applyClassAndOrigin(sheet, { preserveCurrentVitals: true })
}

export function nexProgressHint(nex) {
  const n = Number(nex) || 0
  if (n < 5) return 'NEX 0–4%: ainda Mundano / pré-agente.'
  if (n < 10) return '5%: recebe a classe.'
  if (n < 15) return '10%: escolhe a trilha (aba Habilidades).'
  if (n < 20) return '15%: poder de classe.'
  if (n < 25) return '20%: +1 ponto de atributo.'
  if (n < 30) return '25%: aprimora habilidade inicial (ex.: Eclético/Perito).'
  if (n < 35) return '30%: novo poder / habilidade.'
  if (n < 40) return '35%: pode subir grau de treino (+5 → +10).'
  return 'Continue a progressão de NEX com o mestre.'
}
