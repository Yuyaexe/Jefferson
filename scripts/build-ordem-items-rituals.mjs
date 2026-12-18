import fs from 'fs'
import path from 'path'

const root = process.cwd()
const ritualsExtract = fs.readFileSync(path.join(root, 'scripts', 'rituals-extract.txt'), 'utf8')

function slugify(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function cleanOcr(text) {
  return String(text)
    .replace(/–\s*OO/g, '–1d20')
    .replace(/–\s*O(?=\s)/g, '–1d20')
    .replace(/\bOO\b/g, '1d20')
    .replace(/\s+/g, ' ')
    .trim()
}

function ritualPeCost(circle) {
  const c = Number(circle)
  if (c === 1) return 1
  if (c === 2) return 3
  if (c === 3) return 6
  if (c === 4) return 10
  return null
}

const ELEMENT_MAP = {
  CONHECIMENTO: 'conhecimento',
  ENERGIA: 'energia',
  MORTE: 'morte',
  SANGUE: 'sangue',
  MEDO: 'medo'
}

/** Parse ritual descriptions from extract */
function parseRituals(blob) {
  const start = blob.indexOf('DESCRIÇÃO DOS RITUAIS')
  if (start < 0) throw new Error('ritual descriptions not found')
  let text = blob.slice(start)
  text = text.replace(/===== PAGE \d+ (LEFT|RIGHT) =====/g, '\n')
  text = text.replace(/\n\d{2,3}\n/g, '\n')
  text = text
    .replace(/Cicatri\s+zação/gi, 'Cicatrização')
    .replace(/TecerI\s*lusão/gi, 'Tecer Ilusão')
    .replace(/Canal\s*i\s*zar\s*o\s*Medo/gi, 'Canalizar o Medo')
    .replace(/Def\s*lagração/gi, 'Deflagração')
    .replace(/Def\s*inhar/gi, 'Definhar')
    .replace(/Local\s*i\s*zação/gi, 'Localização')
    .replace(/Polari\s*zação/gi, 'Polarização')
    .replace(/Transf\s*igurar/gi, 'Transfigurar')
    .replace(/Compreensão/gi, 'Compreensão')

  const ritualNames = [
    'Alterar Destino',
    'Alterar Memória',
    'Amaldiçoar Arma',
    'Amaldiçoar Tecnologia',
    'Âncora Temporal',
    'Aprimorar Físico',
    'Aprimorar Mente',
    'Arma Atroz',
    'Armadura de Sangue',
    'Canalizar o Medo',
    'Capturar o Coração',
    'Chamas do Caos',
    'Cicatrização',
    'Cinerária',
    'Coincidência Forçada',
    'Compreensão Paranormal',
    'Conhecendo o Medo',
    'Consumir Manancial',
    'Contato Paranormal',
    'Contenção Fantasmagórica',
    'Controle Mental',
    'Convocação Instantânea',
    'Convocar o Algoz',
    'Corpo Adaptado',
    'Decadência',
    'Definhar',
    'Deflagração de Energia',
    'Desacelerar Impacto',
    'Descarnar',
    'Detecção de Ameaças',
    'Dissipar Ritual',
    'Dissonância Acústica',
    'Distorção Temporal',
    'Distorcer Aparência',
    'Eco Espiral',
    'Eletrocussão',
    'Embaralhar',
    'Enfeitiçar',
    'Esconder dos Olhos',
    'Espirais da Perdição',
    'Ferver Sangue',
    'Fim Inevitável',
    'Flagelo de Sangue',
    'Forma Monstruosa',
    'Fortalecimento Sensorial',
    'Hemofagia',
    'Inexistir',
    'Invadir Mente',
    'Invólucro de Carne',
    'Lâmina do Medo',
    'Localização',
    'Luz',
    'Medo Tangível',
    'Mergulho Mental',
    'Miasma Entrópico',
    'Nuvem de Cinzas',
    'Ódio Incontrolável',
    'Ouvir os Sussurros',
    'Paradoxo',
    'Perturbação',
    'Poeira da Podridão',
    'Polarização Caótica',
    'Possessão',
    'Presença do Medo',
    'Proteção contra Rituais',
    'Purgatório',
    'Rejeitar Névoa',
    'Salto Fantasma',
    'Sopro do Caos',
    'Tecer Ilusão',
    'Tela de Ruído',
    'Teletransporte',
    'Tentáculos de Lodo',
    'Terceiro Olho',
    'Transfigurar Água',
    'Transfigurar Terra',
    'Transfusão Vital',
    'Velocidade Mortal',
    'Vidência',
    'Vínculo de Sangue',
    'Vomitar Pestes',
    'Zerar Entropia'
  ]

  const norm = (s) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')

  function trimAtNextRitual(chunk, currentName) {
    let end = chunk.length
    for (const n of ritualNames) {
      if (n === currentName) continue
      const re = new RegExp(`\\n${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\n`, 'i')
      const m = chunk.match(re)
      if (m && m.index != null && m.index < end) end = m.index
    }
    return chunk.slice(0, end)
  }

  const rituals = []
  const body = text.slice(text.indexOf('DESCRIÇÃO DOS RITUAIS'))

  for (let i = 0; i < ritualNames.length; i++) {
    const name = ritualNames[i]
    const re = new RegExp(`(?:^|\\n)${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\n`, 'im')
    const m = body.match(re)
    if (!m) continue
    const startIdx = m.index ?? body.indexOf(m[0])
    let endIdx = body.length
    for (let j = i + 1; j < ritualNames.length; j++) {
      const re2 = new RegExp(`\\n${ritualNames[j].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n`, 'i')
      const m2 = body.slice(startIdx + 1).match(re2)
      if (m2) {
        endIdx = startIdx + 1 + body.slice(startIdx + 1).indexOf(m2[0])
        break
      }
    }
    let block = trimAtNextRitual(body.slice(startIdx, endIdx), name).trim()
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
    if (!lines.length) continue
    const headerLine = lines.find((l) =>
      /^(CONHECIMENTO|ENERGIA|MORTE|SANGUE|MEDO)(\s+\d+)+\s*$/.test(l.replace(/\s+/g, ' '))
    ) || lines.find((l) => /^(CONHECIMENTO|ENERGIA|MORTE|SANGUE|MEDO)\s+\d/.test(l))

    const elementMatches = [...block.matchAll(/(CONHECIMENTO|ENERGIA|MORTE|SANGUE|MEDO)\s+(\d)/g)]
    const pairs = elementMatches.map((m) => ({
      element: ELEMENT_MAP[m[1]],
      circle: parseInt(m[2], 10)
    }))
    if (!pairs.length) continue

    const fields = {}
    for (const line of lines) {
      const em = line.match(/^Execução:\s*(.+)$/i)
      if (em) fields.execucao = cleanOcr(em[1])
      const al = line.match(/^Alcance:\s*(.+)$/i)
      if (al) fields.alcance = cleanOcr(al[1])
      const aj = line.match(/^Alvo[s]?:\s*(.+)$/i)
      if (aj) fields.alvo = cleanOcr(aj[1])
      const ar = line.match(/^Área:\s*(.+)$/i)
      if (ar) fields.alvo = fields.alvo ? `${fields.alvo}; ${cleanOcr(ar[1])}` : cleanOcr(ar[1])
      const ef = line.match(/^Efeito:\s*(.+)$/i)
      if (ef) fields.alvo = fields.alvo ? `${fields.alvo}; ${cleanOcr(ef[1])}` : cleanOcr(ef[1])
      const du = line.match(/^Duração:\s*(.+)$/i)
      if (du) fields.duracao = cleanOcr(du[1])
      const re2 = line.match(/^Resistência:\s*(.+)$/i)
      if (re2) fields.resistencia = cleanOcr(re2[1])
    }

    let descStart = -1
    for (let k = 0; k < lines.length; k++) {
      if (lines[k].match(/^Resistência:/i)) {
        descStart = k + 1
        break
      }
      if (lines[k].match(/^Duração:/i) && !lines.slice(k + 1).some((x) => x.match(/^Resistência:/i))) {
        descStart = k + 1
        break
      }
    }
    let description = ''
    let trueForm = ''
    if (descStart >= 0) {
      const rest = trimAtNextRitual(lines.slice(descStart).join('\n'), name)
      const vf = rest.split(/Verdadeiro\s*\(/i)
      description = cleanOcr(vf[0].split(/Discente\s*\(/i)[0])
      if (vf.length > 1) {
        trueForm = cleanOcr(
          trimAtNextRitual('Verdadeiro (' + vf.slice(1).join('Verdadeiro ('), name)
        )
      }
    } else {
      description = cleanOcr(lines.slice(2).join(' '))
    }

    for (const { element, circle } of pairs) {
      const idBase = slugify(name)
      const id =
        pairs.length > 1 && name !== 'Amaldiçoar Arma'
          ? `${idBase}-${element}`
          : name === 'Amaldiçoar Arma'
            ? `amaldicoar-arma-${element}`
            : idBase
      rituals.push({
        id,
        name,
        element,
        circle,
        pe: ritualPeCost(circle),
        ...fields,
        description,
        ...(trueForm ? { trueForm } : {})
      })
    }
  }
  return rituals
}

const parsed = parseRituals(ritualsExtract)
console.error('parsed rituals', parsed.length)

// —— Items (from Tabela 3.3–3.8 + descriptions in extract) ——
const weapons = [
  { name: 'Coronhada', dano: '1d4/1d6', critico: 'x2', tipo: 'I', espacos: 0, categoria: '0', tags: ['improvisada'] },
  { name: 'Faca', dano: '1d4', critico: '19', alcance: 'Curto', tipo: 'C', espacos: 1, categoria: '0', tags: ['ágil', 'arremesso'] },
  { name: 'Martelo', dano: '1d6', critico: 'x2', tipo: 'I', espacos: 1, categoria: '0' },
  { name: 'Punhal', dano: '1d4', critico: 'x3', tipo: 'P', espacos: 1, categoria: '0', tags: ['ágil'] },
  { name: 'Bastão', dano: '1d6/1d8', critico: 'x2', tipo: 'I', espacos: 1, categoria: '0' },
  { name: 'Machete', dano: '1d6', critico: '19', tipo: 'C', espacos: 1, categoria: '0' },
  { name: 'Lança', dano: '1d6', critico: 'x2', alcance: 'Curto', tipo: 'P', espacos: 1, categoria: '0', tags: ['arremesso'] },
  { name: 'Cajado', dano: '1d6/1d6', critico: 'x2', tipo: 'I', espacos: 2, categoria: '0', tags: ['ágil'] },
  { name: 'Arco', dano: '1d6', critico: 'x3', alcance: 'Médio', tipo: 'P', espacos: 2, categoria: '0', municao: 'Flechas' },
  { name: 'Besta', dano: '1d8', critico: '19', alcance: 'Médio', tipo: 'P', espacos: 2, categoria: '0', municao: 'Flechas' },
  { name: 'Pistola', dano: '1d12', critico: '18', alcance: 'Curto', tipo: 'B', espacos: 1, categoria: 'I', municao: 'Balas curtas' },
  { name: 'Revólver', dano: '2d6', critico: '19/x3', alcance: 'Curto', tipo: 'B', espacos: 1, categoria: 'I', municao: 'Balas curtas' },
  { name: 'Fuzil de Caça', dano: '2d8', critico: '19/x3', alcance: 'Médio', tipo: 'B', espacos: 2, categoria: 'I', municao: 'Balas longas' },
  { name: 'Machadinha', dano: '1d6', critico: 'x3', alcance: 'Curto', tipo: 'C', espacos: 1, categoria: '0', tags: ['arremesso'] },
  { name: 'Nunchaku', dano: '1d8', critico: 'x2', tipo: 'I', espacos: 1, categoria: '0', tags: ['ágil'] },
  { name: 'Corrente', dano: '1d8', critico: 'x2', tipo: 'I', espacos: 1, categoria: '0' },
  { name: 'Espada', dano: '1d8/1d10', critico: '19', tipo: 'C', espacos: 1, categoria: 'I' },
  { name: 'Florete', dano: '1d6', critico: '18', tipo: 'C', espacos: 1, categoria: 'I', tags: ['ágil'] },
  { name: 'Machado', dano: '1d8', critico: 'x3', tipo: 'C', espacos: 1, categoria: 'I' },
  { name: 'Maça', dano: '2d4', critico: 'x2', tipo: 'I', espacos: 1, categoria: 'I' },
  { name: 'Acha', dano: '1d12', critico: 'x3', tipo: 'C', espacos: 2, categoria: 'I' },
  { name: 'Gadanho', dano: '2d4', critico: 'x4', tipo: 'C', espacos: 2, categoria: 'I' },
  { name: 'Katana', dano: '1d10', critico: '19', tipo: 'C', espacos: 2, categoria: 'I', tags: ['ágil'] },
  { name: 'Marreta', dano: '3d4', critico: 'x2', tipo: 'I', espacos: 2, categoria: 'I' },
  { name: 'Montante', dano: '2d6', critico: '19', tipo: 'C', espacos: 2, categoria: 'I' },
  { name: 'Motosserra', dano: '3d6', critico: 'x2', tipo: 'C', espacos: 2, categoria: 'I' },
  { name: 'Arco Composto', dano: '1d10', critico: 'x3', alcance: 'Médio', tipo: 'P', espacos: 2, categoria: 'I', municao: 'Flechas' },
  { name: 'Balestra', dano: '1d12', critico: '19', alcance: 'Médio', tipo: 'P', espacos: 2, categoria: 'I', municao: 'Flechas' },
  { name: 'Submetralhadora', dano: '2d6', critico: '19/x3', alcance: 'Curto', tipo: 'B', espacos: 1, categoria: 'I', municao: 'Balas curtas', tags: ['automática'] },
  { name: 'Espingarda', dano: '4d6', critico: 'x3', alcance: 'Curto', tipo: 'B', espacos: 2, categoria: 'I', municao: 'Cartuchos' },
  { name: 'Fuzil de Assalto', dano: '2d10', critico: '19/x3', alcance: 'Médio', tipo: 'B', espacos: 2, categoria: 'II', municao: 'Balas longas', tags: ['automática'] },
  { name: 'Fuzil de Precisão', dano: '2d10', critico: '19/x3', alcance: 'Longo', tipo: 'B', espacos: 2, categoria: 'III', municao: 'Balas longas' },
  { name: 'Bazuca', dano: '10d8', critico: 'x2', alcance: 'Médio', tipo: 'I', espacos: 2, categoria: 'III', municao: 'Foguete' },
  { name: 'Lança-chamas', dano: '6d6', critico: 'x2', alcance: 'Curto', tipo: 'Fogo', espacos: 2, categoria: 'III', municao: 'Combustível' },
  { name: 'Metralhadora', dano: '2d12', critico: '19/x3', alcance: 'Médio', tipo: 'B', espacos: 2, categoria: 'II', municao: 'Balas longas', tags: ['automática', 'pesada'] },
  { name: 'Ataque Desarmado', dano: '1d3', critico: 'x2', tipo: 'I', espacos: 0, categoria: '0', tags: ['desarmado', 'não letal'] },
  { name: 'Arma Improvisada', dano: '1d6', critico: 'x2', tipo: 'I', espacos: 1, categoria: '0', tags: ['improvisada'] }
]

const weaponDesc = {
  Acha: 'Um machado grande e pesado, usado no corte de árvores largas.',
  Arco: 'Um arco e flecha comum, próprio para tiro ao alvo.',
  'Arco Composto':
    'Este arco moderno usa materiais de alta tensão e um sistema de roldanas para gerar mais pressão. Ao contrário de outras armas de disparo, permite que você aplique seu valor de Força às rolagens de dano.',
  Balestra:
    'Uma besta pesada, capaz de disparos poderosos. Exige uma ação de movimento para ser recarregada a cada disparo.',
  Bastão:
    'Um cilindro de madeira maciça. Pode ser empunhado com uma mão (dano 1d6) ou com as duas (dano 1d8).',
  Bazuca:
    'Lança-foguetes anti-tanques. Causa dano no alvo e em todos os seres num raio de 3m (Reflexos DT Agi reduz à metade). Exige ação de movimento para recarregar.',
  Besta: 'Arma da antiguidade; exige ação de movimento para recarregar a cada disparo.',
  Cajado:
    'Cabo longo de madeira ou ferro. É ágil e pode ser usado com Combater com Duas Armas como arma de uma mão e leve.',
  Corrente: 'Fornece +2 em testes para desarmar e derrubar.',
  Espada: 'Pode ser empunhada com uma mão (1d8) ou duas (1d10).',
  Espingarda: 'Causa apenas metade do dano em alcance médio ou maior.',
  Faca: 'Ágil e pode ser arremessada.',
  Florete: 'Espada de esgrima; é ágil.',
  'Fuzil de Assalto': 'Arma automática padrão de exércitos modernos.',
  'Fuzil de Caça': 'Popular entre caçadores e atiradores esportistas.',
  'Fuzil de Precisão':
    'Disparos longos e precisos. Se for veterano em Pontaria e mirar, recebe +5 na margem de ameaça.',
  Gadanho: 'Ferramenta agrícola de duas mãos.',
  Katana: 'Ágil; veteranos em Luta podem usá-la com uma mão.',
  Lança: 'Pode ser arremessada.',
  'Lança-chamas':
    'Atinge todos em linha de 1,5m de largura com alcance curto. Seres atingidos ficam em chamas.',
  Machadinha: 'Pode ser arremessada.',
  Machado: 'Ferramenta de lenhadores capaz de ferimentos terríveis.',
  Maça: 'Bastão com cabeça metálica cheia de protuberâncias.',
  Marreta: 'Ferramenta de demolição.',
  Metralhadora:
    'Exige Força 4+ ou ação de movimento para apoiar no tripé; caso contrário –5 em ataques. Automática.',
  Montante: 'Espada enorme de cerca de 1,5m.',
  Motosserra:
    'Sempre que rolar 6 em um dado de dano, role um dado adicional. Desajeitada: –1d20 nos testes de ataque. Ligar gasta ação de movimento.',
  Nunchaku: 'Ágil.',
  Pistola: 'Arma de mão comum entre policiais e militares.',
  Punhal: 'Ágil; lâmina longa usada em rituais.',
  Revólver: 'Arma de fogo comum e confiável.',
  Submetralhadora: 'Automática; empunhada com uma mão.'
}

const municoes = [
  { name: 'Balas Curtas', categoria: '0', espacos: 1, summary: '2 cenas; pistolas, revólveres e SMGs' },
  { name: 'Balas Longas', categoria: 'I', espacos: 1, summary: '1 cena; fuzis e metralhadoras' },
  { name: 'Cartuchos', categoria: 'I', espacos: 1, summary: '1 cena; espingardas' },
  { name: 'Combustível', categoria: 'I', espacos: 1, summary: '1 cena; lança-chamas' },
  { name: 'Flechas', categoria: '0', espacos: 1, summary: '1 missão; arcos e bestas' },
  { name: 'Foguete', categoria: 'I', espacos: 1, summary: '1 disparo; bazucas' }
]

const protecoes = [
  {
    name: 'Proteção Leve',
    categoria: 'I',
    espacos: 2,
    defesa: '+5',
    description: 'Jaqueta de couro pesada ou colete de kevlar. Tipicamente usada por seguranças e policiais.'
  },
  {
    name: 'Proteção Pesada',
    categoria: 'II',
    espacos: 5,
    defesa: '+10',
    description:
      'Equipamento de forças especiais. RD 2 (balístico, corte, impacto, perfuração). –5 em perícias com penalidade de carga.'
  },
  {
    name: 'Escudo',
    categoria: 'I',
    espacos: 2,
    defesa: '+2',
    description:
      'Empunhado em uma mão; bônus acumula com proteção. Conta como proteção pesada para proficiência.'
  }
]

const geral = [
  { name: 'Kit de Perícia', categoria: '0', espacos: 1 },
  { name: 'Utensílio', categoria: 'I', espacos: 1, summary: '+2 em uma perícia (exceto Luta e Pontaria)' },
  { name: 'Vestimenta', categoria: 'I', espacos: 1, summary: '+2 em uma perícia; até 2 vestimentas' },
  { name: 'Granada de Atordoamento', categoria: '0', espacos: 1, summary: 'Raio 6m; atordoado 1 rodada' },
  { name: 'Granada de Fragmentação', categoria: 'I', espacos: 1, summary: '8d6 perfuração, raio 6m' },
  { name: 'Granada de Fumaça', categoria: '0', espacos: 1, summary: 'Cegos e camuflagem total, 2 rodadas' },
  { name: 'Granada Incendiária', categoria: 'I', espacos: 1, summary: '6d6 fogo; alvos em chamas' },
  { name: 'Mina Antipessoal', categoria: 'I', espacos: 1, summary: 'Cone 6m; 12d6 perfuração' },
  { name: 'Algemas', categoria: '0', espacos: 1 },
  { name: 'Arpéu', categoria: '0', espacos: 1 },
  { name: 'Bandoleira', categoria: 'I', espacos: 1, summary: 'Sacar/guardar item como ação livre, 1×/rodada' },
  { name: 'Binóculos', categoria: '0', espacos: 1, summary: '+5 Percepção à distância' },
  { name: 'Bloqueador de Sinal', categoria: 'I', espacos: 1 },
  { name: 'Cicatrizante', categoria: 'I', espacos: 1, summary: 'Curar 2d8+2 PV (adjacente)' },
  { name: 'Corda', categoria: '0', espacos: 1 },
  { name: 'Equipamento de Sobrevivência', categoria: '0', espacos: 2, summary: '+5 Sobrevivência' },
  { name: 'Lanterna Tática', categoria: 'I', espacos: 1 },
  { name: 'Máscara de Gás', categoria: '0', espacos: 1, summary: '+10 Fortitude (respiração)' },
  { name: 'Mochila Militar', categoria: 'I', espacos: 0, summary: '+2 capacidade de carga' },
  { name: 'Óculos de Visão Térmica', categoria: 'I', espacos: 1, summary: 'Ignora penalidade por camuflagem' },
  { name: 'Pé de Cabra', categoria: '0', espacos: 1 },
  { name: 'Pistola de Dardos', categoria: 'I', espacos: 1 },
  { name: 'Pistola Sinalizadora', categoria: '0', espacos: 1 },
  { name: 'Soqueira', categoria: '0', espacos: 1, summary: '+1 dano desarmado letal' },
  { name: 'Spray de Pimenta', categoria: 'I', espacos: 1 },
  { name: 'Taser', categoria: 'I', espacos: 1 },
  { name: 'Traje Hazmat', categoria: 'I', espacos: 2, summary: 'RD químico 10' },
  { name: 'Componentes Ritualísticos', categoria: 'I', espacos: 1, summary: 'Necessários para rituais (exceto Medo)' },
  { name: 'Amarras de (Elemento)', categoria: 'I', espacos: 1 },
  { name: 'Câmera de Aura Paranormal', categoria: 'II', espacos: 1 }
]

const amaldicoados = [
  {
    name: 'Maldição Antielemento (arma)',
    summary: 'Conhecimento; +4d8 vs criaturas de um elemento',
    description: 'Gaste 2 PE ao acertar para +4d8 de dano contra criaturas do elemento escolhido.'
  },
  {
    name: 'Maldição Ritualística (arma)',
    summary: 'Conhecimento; armazena ritual em arma',
    description: 'Armazena um ritual de alvo ou área e descarrega ao acertar ataque.'
  },
  {
    name: 'Maldição Empuxo (arma)',
    summary: 'Energia; arremesso sobrenatural',
    description: '+1 dado de dano ao arremessar; arma volta ao portador.'
  },
  {
    name: 'Maldição Lancinante (arma)',
    summary: 'Sangue; +1d8 Sangue (× crítico)',
    description: 'Ferimentos terríveis com dano de Sangue adicional.'
  },
  {
    name: 'Maldição Abascanta (proteção)',
    summary: 'Conhecimento; reflete ritual',
    description: '+5 vs rituais; 1×/cena pode refletir ritual de volta ao conjurador.'
  },
  {
    name: 'Maldição Regenerativa (proteção)',
    summary: 'Sangue; RD 10 Sangue',
    description: 'Resistência a Sangue 10; 1 PE para curar 1d12 PV.'
  }
]

function buildItemsJs() {
  const ITEMS = []
  for (const w of weapons) {
    const desc = weaponDesc[w.name] || ''
    const summaryParts = [
      w.categoria != null ? `Cat. ${w.categoria}` : null,
      w.dano ? `Dano ${w.dano}` : null,
      w.critico ? `Crítico ${w.critico}` : null,
      w.alcance || null,
      w.tipo ? `Tipo ${w.tipo}` : null
    ].filter(Boolean)
    ITEMS.push({
      id: slugify(w.name),
      name: w.name,
      category: 'armas',
      summary: summaryParts.join(' · '),
      description: desc,
      meta: {
        categoria: w.categoria,
        dano: w.dano,
        critico: w.critico,
        tipo: w.tipo,
        alcance: w.alcance,
        espacos: w.espacos,
        municao: w.municao,
        tags: w.tags
      }
    })
  }
  for (const m of municoes) {
    ITEMS.push({
      id: slugify(m.name),
      name: m.name,
      category: 'municoes',
      summary: `Cat. ${m.categoria} · ${m.summary}`,
      description: m.summary,
      meta: { categoria: m.categoria, espacos: m.espacos, tags: ['munição'] }
    })
  }
  for (const p of protecoes) {
    ITEMS.push({
      id: slugify(p.name),
      name: p.name,
      category: 'protecoes',
      summary: `Defesa ${p.defesa} · Cat. ${p.categoria} · ${p.espacos} espaços`,
      description: p.description,
      meta: { categoria: p.categoria, espacos: p.espacos, defesa: p.defesa }
    })
  }
  for (const g of geral) {
    ITEMS.push({
      id: slugify(g.name),
      name: g.name,
      category: 'geral',
      summary: g.summary || `Cat. ${g.categoria} · ${g.espacos} espaço(s)`,
      description: g.summary || `Equipamento geral (categoria ${g.categoria}).`,
      meta: { categoria: g.categoria, espacos: g.espacos }
    })
  }
  for (const a of amaldicoados) {
    ITEMS.push({
      id: slugify(a.name),
      name: a.name,
      category: 'amaldicoados',
      summary: a.summary,
      description: a.description,
      meta: { tags: ['amaldiçoado'] }
    })
  }
  return ITEMS
}

const ITEMS = buildItemsJs()

function esc(s) {
  return JSON.stringify(s)
}

const ritualsJs = `// Gerado por scripts/build-ordem-items-rituals.mjs — fonte: ordem-paranormal-rpg v1.3

export const RITUAL_ELEMENTS = [
  { id: 'conhecimento', label: 'Conhecimento' },
  { id: 'energia', label: 'Energia' },
  { id: 'morte', label: 'Morte' },
  { id: 'sangue', label: 'Sangue' },
  { id: 'medo', label: 'Medo' }
]

export const RITUAL_CIRCLES = [1, 2, 3, 4]

/** Custo em PE por círculo (Tabela 5.2). */
export function ritualPeCost(circle) {
  const c = Number(circle)
  if (c === 1) return 1
  if (c === 2) return 3
  if (c === 3) return 6
  if (c === 4) return 10
  return null
}

export const RITUALS = ${JSON.stringify(parsed, null, 2)}

const ritualById = new Map(RITUALS.map((r) => [r.id, r]))

/**
 * @param {{ element?: string, circle?: number, query?: string }} [filters]
 */
export function listRituals({ element, circle, query } = {}) {
  const q = String(query || '').trim().toLowerCase()
  return RITUALS.filter((r) => {
    if (element && element !== 'todos' && r.element !== element) return false
    if (circle != null && Number(circle) !== Number(r.circle)) return false
    if (!q) return true
    const hay = [
      r.name,
      r.description,
      r.element,
      r.execucao,
      r.alvo,
      r.trueForm || ''
    ]
      .join(' ')
      .toLowerCase()
    return hay.includes(q)
  })
}

export function getRitual(id) {
  return ritualById.get(id) || null
}
`

const itemsJs = `// Gerado por scripts/build-ordem-items-rituals.mjs — fonte: ordem-paranormal-rpg v1.3

export const ITEM_CATEGORIES = [
  { id: 'armas', label: 'Armas' },
  { id: 'municoes', label: 'Munições' },
  { id: 'protecoes', label: 'Proteções' },
  { id: 'geral', label: 'Geral' },
  { id: 'amaldicoados', label: 'Amaldiçoados' }
]

export const ITEMS = ${JSON.stringify(ITEMS, null, 2)}

const itemById = new Map(ITEMS.map((i) => [i.id, i]))

/**
 * @param {{ category?: string, query?: string }} [filters]
 */
export function listItems({ category, query } = {}) {
  const q = String(query || '').trim().toLowerCase()
  return ITEMS.filter((i) => {
    if (category && i.category !== category) return false
    if (!q) return true
    const hay = [i.name, i.summary, i.description, JSON.stringify(i.meta || {})]
      .join(' ')
      .toLowerCase()
    return hay.includes(q)
  })
}

export function getItem(id) {
  return itemById.get(id) || null
}
`

fs.writeFileSync(path.join(root, 'src', 'data', 'ordemParanormalRituals.js'), ritualsJs)
fs.writeFileSync(path.join(root, 'src', 'data', 'ordemParanormalItems.js'), itemsJs)

const itemCounts = {}
for (const i of ITEMS) itemCounts[i.category] = (itemCounts[i.category] || 0) + 1

const ritualByEl = {}
const ritualByCircle = {}
for (const r of parsed) {
  ritualByEl[r.element] = (ritualByEl[r.element] || 0) + 1
  ritualByCircle[r.circle] = (ritualByCircle[r.circle] || 0) + 1
}

console.log(JSON.stringify({ items: itemCounts, ritualsByElement: ritualByEl, ritualsByCircle: ritualByCircle }, null, 2))