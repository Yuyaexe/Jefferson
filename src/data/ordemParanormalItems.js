// Gerado por scripts/build-ordem-items-rituals.mjs — fonte: ordem-paranormal-rpg v1.3

export const ITEM_CATEGORIES = [
  { id: 'armas', label: 'Armas' },
  { id: 'municoes', label: 'Munições' },
  { id: 'protecoes', label: 'Proteções' },
  { id: 'geral', label: 'Geral' },
  { id: 'amaldicoados', label: 'Amaldiçoados' }
]

export const ITEMS = [
  {
    "id": "coronhada",
    "name": "Coronhada",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d4/1d6 · Crítico x2 · Tipo I",
    "description": "",
    "meta": {
      "categoria": "0",
      "dano": "1d4/1d6",
      "critico": "x2",
      "tipo": "I",
      "espacos": 0,
      "tags": [
        "improvisada"
      ]
    }
  },
  {
    "id": "faca",
    "name": "Faca",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d4 · Crítico 19 · Curto · Tipo C",
    "description": "Ágil e pode ser arremessada.",
    "meta": {
      "categoria": "0",
      "dano": "1d4",
      "critico": "19",
      "tipo": "C",
      "alcance": "Curto",
      "espacos": 1,
      "tags": [
        "ágil",
        "arremesso"
      ]
    }
  },
  {
    "id": "martelo",
    "name": "Martelo",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d6 · Crítico x2 · Tipo I",
    "description": "",
    "meta": {
      "categoria": "0",
      "dano": "1d6",
      "critico": "x2",
      "tipo": "I",
      "espacos": 1
    }
  },
  {
    "id": "punhal",
    "name": "Punhal",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d4 · Crítico x3 · Tipo P",
    "description": "Ágil; lâmina longa usada em rituais.",
    "meta": {
      "categoria": "0",
      "dano": "1d4",
      "critico": "x3",
      "tipo": "P",
      "espacos": 1,
      "tags": [
        "ágil"
      ]
    }
  },
  {
    "id": "bastao",
    "name": "Bastão",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d6/1d8 · Crítico x2 · Tipo I",
    "description": "Um cilindro de madeira maciça. Pode ser empunhado com uma mão (dano 1d6) ou com as duas (dano 1d8).",
    "meta": {
      "categoria": "0",
      "dano": "1d6/1d8",
      "critico": "x2",
      "tipo": "I",
      "espacos": 1
    }
  },
  {
    "id": "machete",
    "name": "Machete",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d6 · Crítico 19 · Tipo C",
    "description": "",
    "meta": {
      "categoria": "0",
      "dano": "1d6",
      "critico": "19",
      "tipo": "C",
      "espacos": 1
    }
  },
  {
    "id": "lanca",
    "name": "Lança",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d6 · Crítico x2 · Curto · Tipo P",
    "description": "Pode ser arremessada.",
    "meta": {
      "categoria": "0",
      "dano": "1d6",
      "critico": "x2",
      "tipo": "P",
      "alcance": "Curto",
      "espacos": 1,
      "tags": [
        "arremesso"
      ]
    }
  },
  {
    "id": "cajado",
    "name": "Cajado",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d6/1d6 · Crítico x2 · Tipo I",
    "description": "Cabo longo de madeira ou ferro. É ágil e pode ser usado com Combater com Duas Armas como arma de uma mão e leve.",
    "meta": {
      "categoria": "0",
      "dano": "1d6/1d6",
      "critico": "x2",
      "tipo": "I",
      "espacos": 2,
      "tags": [
        "ágil"
      ]
    }
  },
  {
    "id": "arco",
    "name": "Arco",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d6 · Crítico x3 · Médio · Tipo P",
    "description": "Um arco e flecha comum, próprio para tiro ao alvo.",
    "meta": {
      "categoria": "0",
      "dano": "1d6",
      "critico": "x3",
      "tipo": "P",
      "alcance": "Médio",
      "espacos": 2,
      "municao": "Flechas"
    }
  },
  {
    "id": "besta",
    "name": "Besta",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d8 · Crítico 19 · Médio · Tipo P",
    "description": "Arma da antiguidade; exige ação de movimento para recarregar a cada disparo.",
    "meta": {
      "categoria": "0",
      "dano": "1d8",
      "critico": "19",
      "tipo": "P",
      "alcance": "Médio",
      "espacos": 2,
      "municao": "Flechas"
    }
  },
  {
    "id": "pistola",
    "name": "Pistola",
    "category": "armas",
    "summary": "Cat. I · Dano 1d12 · Crítico 18 · Curto · Tipo B",
    "description": "Arma de mão comum entre policiais e militares.",
    "meta": {
      "categoria": "I",
      "dano": "1d12",
      "critico": "18",
      "tipo": "B",
      "alcance": "Curto",
      "espacos": 1,
      "municao": "Balas curtas"
    }
  },
  {
    "id": "revolver",
    "name": "Revólver",
    "category": "armas",
    "summary": "Cat. I · Dano 2d6 · Crítico 19/x3 · Curto · Tipo B",
    "description": "Arma de fogo comum e confiável.",
    "meta": {
      "categoria": "I",
      "dano": "2d6",
      "critico": "19/x3",
      "tipo": "B",
      "alcance": "Curto",
      "espacos": 1,
      "municao": "Balas curtas"
    }
  },
  {
    "id": "fuzil-de-caca",
    "name": "Fuzil de Caça",
    "category": "armas",
    "summary": "Cat. I · Dano 2d8 · Crítico 19/x3 · Médio · Tipo B",
    "description": "Popular entre caçadores e atiradores esportistas.",
    "meta": {
      "categoria": "I",
      "dano": "2d8",
      "critico": "19/x3",
      "tipo": "B",
      "alcance": "Médio",
      "espacos": 2,
      "municao": "Balas longas"
    }
  },
  {
    "id": "machadinha",
    "name": "Machadinha",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d6 · Crítico x3 · Curto · Tipo C",
    "description": "Pode ser arremessada.",
    "meta": {
      "categoria": "0",
      "dano": "1d6",
      "critico": "x3",
      "tipo": "C",
      "alcance": "Curto",
      "espacos": 1,
      "tags": [
        "arremesso"
      ]
    }
  },
  {
    "id": "nunchaku",
    "name": "Nunchaku",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d8 · Crítico x2 · Tipo I",
    "description": "Ágil.",
    "meta": {
      "categoria": "0",
      "dano": "1d8",
      "critico": "x2",
      "tipo": "I",
      "espacos": 1,
      "tags": [
        "ágil"
      ]
    }
  },
  {
    "id": "corrente",
    "name": "Corrente",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d8 · Crítico x2 · Tipo I",
    "description": "Fornece +2 em testes para desarmar e derrubar.",
    "meta": {
      "categoria": "0",
      "dano": "1d8",
      "critico": "x2",
      "tipo": "I",
      "espacos": 1
    }
  },
  {
    "id": "espada",
    "name": "Espada",
    "category": "armas",
    "summary": "Cat. I · Dano 1d8/1d10 · Crítico 19 · Tipo C",
    "description": "Pode ser empunhada com uma mão (1d8) ou duas (1d10).",
    "meta": {
      "categoria": "I",
      "dano": "1d8/1d10",
      "critico": "19",
      "tipo": "C",
      "espacos": 1
    }
  },
  {
    "id": "florete",
    "name": "Florete",
    "category": "armas",
    "summary": "Cat. I · Dano 1d6 · Crítico 18 · Tipo C",
    "description": "Espada de esgrima; é ágil.",
    "meta": {
      "categoria": "I",
      "dano": "1d6",
      "critico": "18",
      "tipo": "C",
      "espacos": 1,
      "tags": [
        "ágil"
      ]
    }
  },
  {
    "id": "machado",
    "name": "Machado",
    "category": "armas",
    "summary": "Cat. I · Dano 1d8 · Crítico x3 · Tipo C",
    "description": "Ferramenta de lenhadores capaz de ferimentos terríveis.",
    "meta": {
      "categoria": "I",
      "dano": "1d8",
      "critico": "x3",
      "tipo": "C",
      "espacos": 1
    }
  },
  {
    "id": "maca",
    "name": "Maça",
    "category": "armas",
    "summary": "Cat. I · Dano 2d4 · Crítico x2 · Tipo I",
    "description": "Bastão com cabeça metálica cheia de protuberâncias.",
    "meta": {
      "categoria": "I",
      "dano": "2d4",
      "critico": "x2",
      "tipo": "I",
      "espacos": 1
    }
  },
  {
    "id": "acha",
    "name": "Acha",
    "category": "armas",
    "summary": "Cat. I · Dano 1d12 · Crítico x3 · Tipo C",
    "description": "Um machado grande e pesado, usado no corte de árvores largas.",
    "meta": {
      "categoria": "I",
      "dano": "1d12",
      "critico": "x3",
      "tipo": "C",
      "espacos": 2
    }
  },
  {
    "id": "gadanho",
    "name": "Gadanho",
    "category": "armas",
    "summary": "Cat. I · Dano 2d4 · Crítico x4 · Tipo C",
    "description": "Ferramenta agrícola de duas mãos.",
    "meta": {
      "categoria": "I",
      "dano": "2d4",
      "critico": "x4",
      "tipo": "C",
      "espacos": 2
    }
  },
  {
    "id": "katana",
    "name": "Katana",
    "category": "armas",
    "summary": "Cat. I · Dano 1d10 · Crítico 19 · Tipo C",
    "description": "Ágil; veteranos em Luta podem usá-la com uma mão.",
    "meta": {
      "categoria": "I",
      "dano": "1d10",
      "critico": "19",
      "tipo": "C",
      "espacos": 2,
      "tags": [
        "ágil"
      ]
    }
  },
  {
    "id": "marreta",
    "name": "Marreta",
    "category": "armas",
    "summary": "Cat. I · Dano 3d4 · Crítico x2 · Tipo I",
    "description": "Ferramenta de demolição.",
    "meta": {
      "categoria": "I",
      "dano": "3d4",
      "critico": "x2",
      "tipo": "I",
      "espacos": 2
    }
  },
  {
    "id": "montante",
    "name": "Montante",
    "category": "armas",
    "summary": "Cat. I · Dano 2d6 · Crítico 19 · Tipo C",
    "description": "Espada enorme de cerca de 1,5m.",
    "meta": {
      "categoria": "I",
      "dano": "2d6",
      "critico": "19",
      "tipo": "C",
      "espacos": 2
    }
  },
  {
    "id": "motosserra",
    "name": "Motosserra",
    "category": "armas",
    "summary": "Cat. I · Dano 3d6 · Crítico x2 · Tipo C",
    "description": "Sempre que rolar 6 em um dado de dano, role um dado adicional. Desajeitada: –1d20 nos testes de ataque. Ligar gasta ação de movimento.",
    "meta": {
      "categoria": "I",
      "dano": "3d6",
      "critico": "x2",
      "tipo": "C",
      "espacos": 2
    }
  },
  {
    "id": "arco-composto",
    "name": "Arco Composto",
    "category": "armas",
    "summary": "Cat. I · Dano 1d10 · Crítico x3 · Médio · Tipo P",
    "description": "Este arco moderno usa materiais de alta tensão e um sistema de roldanas para gerar mais pressão. Ao contrário de outras armas de disparo, permite que você aplique seu valor de Força às rolagens de dano.",
    "meta": {
      "categoria": "I",
      "dano": "1d10",
      "critico": "x3",
      "tipo": "P",
      "alcance": "Médio",
      "espacos": 2,
      "municao": "Flechas"
    }
  },
  {
    "id": "balestra",
    "name": "Balestra",
    "category": "armas",
    "summary": "Cat. I · Dano 1d12 · Crítico 19 · Médio · Tipo P",
    "description": "Uma besta pesada, capaz de disparos poderosos. Exige uma ação de movimento para ser recarregada a cada disparo.",
    "meta": {
      "categoria": "I",
      "dano": "1d12",
      "critico": "19",
      "tipo": "P",
      "alcance": "Médio",
      "espacos": 2,
      "municao": "Flechas"
    }
  },
  {
    "id": "submetralhadora",
    "name": "Submetralhadora",
    "category": "armas",
    "summary": "Cat. I · Dano 2d6 · Crítico 19/x3 · Curto · Tipo B",
    "description": "Automática; empunhada com uma mão.",
    "meta": {
      "categoria": "I",
      "dano": "2d6",
      "critico": "19/x3",
      "tipo": "B",
      "alcance": "Curto",
      "espacos": 1,
      "municao": "Balas curtas",
      "tags": [
        "automática"
      ]
    }
  },
  {
    "id": "espingarda",
    "name": "Espingarda",
    "category": "armas",
    "summary": "Cat. I · Dano 4d6 · Crítico x3 · Curto · Tipo B",
    "description": "Causa apenas metade do dano em alcance médio ou maior.",
    "meta": {
      "categoria": "I",
      "dano": "4d6",
      "critico": "x3",
      "tipo": "B",
      "alcance": "Curto",
      "espacos": 2,
      "municao": "Cartuchos"
    }
  },
  {
    "id": "fuzil-de-assalto",
    "name": "Fuzil de Assalto",
    "category": "armas",
    "summary": "Cat. II · Dano 2d10 · Crítico 19/x3 · Médio · Tipo B",
    "description": "Arma automática padrão de exércitos modernos.",
    "meta": {
      "categoria": "II",
      "dano": "2d10",
      "critico": "19/x3",
      "tipo": "B",
      "alcance": "Médio",
      "espacos": 2,
      "municao": "Balas longas",
      "tags": [
        "automática"
      ]
    }
  },
  {
    "id": "fuzil-de-precisao",
    "name": "Fuzil de Precisão",
    "category": "armas",
    "summary": "Cat. III · Dano 2d10 · Crítico 19/x3 · Longo · Tipo B",
    "description": "Disparos longos e precisos. Se for veterano em Pontaria e mirar, recebe +5 na margem de ameaça.",
    "meta": {
      "categoria": "III",
      "dano": "2d10",
      "critico": "19/x3",
      "tipo": "B",
      "alcance": "Longo",
      "espacos": 2,
      "municao": "Balas longas"
    }
  },
  {
    "id": "bazuca",
    "name": "Bazuca",
    "category": "armas",
    "summary": "Cat. III · Dano 10d8 · Crítico x2 · Médio · Tipo I",
    "description": "Lança-foguetes anti-tanques. Causa dano no alvo e em todos os seres num raio de 3m (Reflexos DT Agi reduz à metade). Exige ação de movimento para recarregar.",
    "meta": {
      "categoria": "III",
      "dano": "10d8",
      "critico": "x2",
      "tipo": "I",
      "alcance": "Médio",
      "espacos": 2,
      "municao": "Foguete"
    }
  },
  {
    "id": "lanca-chamas",
    "name": "Lança-chamas",
    "category": "armas",
    "summary": "Cat. III · Dano 6d6 · Crítico x2 · Curto · Tipo Fogo",
    "description": "Atinge todos em linha de 1,5m de largura com alcance curto. Seres atingidos ficam em chamas.",
    "meta": {
      "categoria": "III",
      "dano": "6d6",
      "critico": "x2",
      "tipo": "Fogo",
      "alcance": "Curto",
      "espacos": 2,
      "municao": "Combustível"
    }
  },
  {
    "id": "metralhadora",
    "name": "Metralhadora",
    "category": "armas",
    "summary": "Cat. II · Dano 2d12 · Crítico 19/x3 · Médio · Tipo B",
    "description": "Exige Força 4+ ou ação de movimento para apoiar no tripé; caso contrário –5 em ataques. Automática.",
    "meta": {
      "categoria": "II",
      "dano": "2d12",
      "critico": "19/x3",
      "tipo": "B",
      "alcance": "Médio",
      "espacos": 2,
      "municao": "Balas longas",
      "tags": [
        "automática",
        "pesada"
      ]
    }
  },
  {
    "id": "ataque-desarmado",
    "name": "Ataque Desarmado",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d3 · Crítico x2 · Tipo I",
    "description": "",
    "meta": {
      "categoria": "0",
      "dano": "1d3",
      "critico": "x2",
      "tipo": "I",
      "espacos": 0,
      "tags": [
        "desarmado",
        "não letal"
      ]
    }
  },
  {
    "id": "arma-improvisada",
    "name": "Arma Improvisada",
    "category": "armas",
    "summary": "Cat. 0 · Dano 1d6 · Crítico x2 · Tipo I",
    "description": "",
    "meta": {
      "categoria": "0",
      "dano": "1d6",
      "critico": "x2",
      "tipo": "I",
      "espacos": 1,
      "tags": [
        "improvisada"
      ]
    }
  },
  {
    "id": "balas-curtas",
    "name": "Balas Curtas",
    "category": "municoes",
    "summary": "Cat. 0 · 2 cenas; pistolas, revólveres e SMGs",
    "description": "2 cenas; pistolas, revólveres e SMGs",
    "meta": {
      "categoria": "0",
      "espacos": 1,
      "tags": [
        "munição"
      ]
    }
  },
  {
    "id": "balas-longas",
    "name": "Balas Longas",
    "category": "municoes",
    "summary": "Cat. I · 1 cena; fuzis e metralhadoras",
    "description": "1 cena; fuzis e metralhadoras",
    "meta": {
      "categoria": "I",
      "espacos": 1,
      "tags": [
        "munição"
      ]
    }
  },
  {
    "id": "cartuchos",
    "name": "Cartuchos",
    "category": "municoes",
    "summary": "Cat. I · 1 cena; espingardas",
    "description": "1 cena; espingardas",
    "meta": {
      "categoria": "I",
      "espacos": 1,
      "tags": [
        "munição"
      ]
    }
  },
  {
    "id": "combustivel",
    "name": "Combustível",
    "category": "municoes",
    "summary": "Cat. I · 1 cena; lança-chamas",
    "description": "1 cena; lança-chamas",
    "meta": {
      "categoria": "I",
      "espacos": 1,
      "tags": [
        "munição"
      ]
    }
  },
  {
    "id": "flechas",
    "name": "Flechas",
    "category": "municoes",
    "summary": "Cat. 0 · 1 missão; arcos e bestas",
    "description": "1 missão; arcos e bestas",
    "meta": {
      "categoria": "0",
      "espacos": 1,
      "tags": [
        "munição"
      ]
    }
  },
  {
    "id": "foguete",
    "name": "Foguete",
    "category": "municoes",
    "summary": "Cat. I · 1 disparo; bazucas",
    "description": "1 disparo; bazucas",
    "meta": {
      "categoria": "I",
      "espacos": 1,
      "tags": [
        "munição"
      ]
    }
  },
  {
    "id": "protecao-leve",
    "name": "Proteção Leve",
    "category": "protecoes",
    "summary": "Defesa +5 · Cat. I · 2 espaços",
    "description": "Jaqueta de couro pesada ou colete de kevlar. Tipicamente usada por seguranças e policiais.",
    "meta": {
      "categoria": "I",
      "espacos": 2,
      "defesa": "+5"
    }
  },
  {
    "id": "protecao-pesada",
    "name": "Proteção Pesada",
    "category": "protecoes",
    "summary": "Defesa +10 · Cat. II · 5 espaços",
    "description": "Equipamento de forças especiais. RD 2 (balístico, corte, impacto, perfuração). –5 em perícias com penalidade de carga.",
    "meta": {
      "categoria": "II",
      "espacos": 5,
      "defesa": "+10"
    }
  },
  {
    "id": "escudo",
    "name": "Escudo",
    "category": "protecoes",
    "summary": "Defesa +2 · Cat. I · 2 espaços",
    "description": "Empunhado em uma mão; bônus acumula com proteção. Conta como proteção pesada para proficiência.",
    "meta": {
      "categoria": "I",
      "espacos": 2,
      "defesa": "+2"
    }
  },
  {
    "id": "kit-de-pericia",
    "name": "Kit de Perícia",
    "category": "geral",
    "summary": "Cat. 0 · 1 espaço(s)",
    "description": "Equipamento geral (categoria 0).",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "utensilio",
    "name": "Utensílio",
    "category": "geral",
    "summary": "+2 em uma perícia (exceto Luta e Pontaria)",
    "description": "+2 em uma perícia (exceto Luta e Pontaria)",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "vestimenta",
    "name": "Vestimenta",
    "category": "geral",
    "summary": "+2 em uma perícia; até 2 vestimentas",
    "description": "+2 em uma perícia; até 2 vestimentas",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "granada-de-atordoamento",
    "name": "Granada de Atordoamento",
    "category": "geral",
    "summary": "Raio 6m; atordoado 1 rodada",
    "description": "Raio 6m; atordoado 1 rodada",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "granada-de-fragmentacao",
    "name": "Granada de Fragmentação",
    "category": "geral",
    "summary": "8d6 perfuração, raio 6m",
    "description": "8d6 perfuração, raio 6m",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "granada-de-fumaca",
    "name": "Granada de Fumaça",
    "category": "geral",
    "summary": "Cegos e camuflagem total, 2 rodadas",
    "description": "Cegos e camuflagem total, 2 rodadas",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "granada-incendiaria",
    "name": "Granada Incendiária",
    "category": "geral",
    "summary": "6d6 fogo; alvos em chamas",
    "description": "6d6 fogo; alvos em chamas",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "mina-antipessoal",
    "name": "Mina Antipessoal",
    "category": "geral",
    "summary": "Cone 6m; 12d6 perfuração",
    "description": "Cone 6m; 12d6 perfuração",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "algemas",
    "name": "Algemas",
    "category": "geral",
    "summary": "Cat. 0 · 1 espaço(s)",
    "description": "Equipamento geral (categoria 0).",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "arpeu",
    "name": "Arpéu",
    "category": "geral",
    "summary": "Cat. 0 · 1 espaço(s)",
    "description": "Equipamento geral (categoria 0).",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "bandoleira",
    "name": "Bandoleira",
    "category": "geral",
    "summary": "Sacar/guardar item como ação livre, 1×/rodada",
    "description": "Sacar/guardar item como ação livre, 1×/rodada",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "binoculos",
    "name": "Binóculos",
    "category": "geral",
    "summary": "+5 Percepção à distância",
    "description": "+5 Percepção à distância",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "bloqueador-de-sinal",
    "name": "Bloqueador de Sinal",
    "category": "geral",
    "summary": "Cat. I · 1 espaço(s)",
    "description": "Equipamento geral (categoria I).",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "cicatrizante",
    "name": "Cicatrizante",
    "category": "geral",
    "summary": "Curar 2d8+2 PV (adjacente)",
    "description": "Curar 2d8+2 PV (adjacente)",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "corda",
    "name": "Corda",
    "category": "geral",
    "summary": "Cat. 0 · 1 espaço(s)",
    "description": "Equipamento geral (categoria 0).",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "equipamento-de-sobrevivencia",
    "name": "Equipamento de Sobrevivência",
    "category": "geral",
    "summary": "+5 Sobrevivência",
    "description": "+5 Sobrevivência",
    "meta": {
      "categoria": "0",
      "espacos": 2
    }
  },
  {
    "id": "lanterna-tatica",
    "name": "Lanterna Tática",
    "category": "geral",
    "summary": "Cat. I · 1 espaço(s)",
    "description": "Equipamento geral (categoria I).",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "mascara-de-gas",
    "name": "Máscara de Gás",
    "category": "geral",
    "summary": "+10 Fortitude (respiração)",
    "description": "+10 Fortitude (respiração)",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "mochila-militar",
    "name": "Mochila Militar",
    "category": "geral",
    "summary": "+2 capacidade de carga",
    "description": "+2 capacidade de carga",
    "meta": {
      "categoria": "I",
      "espacos": 0
    }
  },
  {
    "id": "oculos-de-visao-termica",
    "name": "Óculos de Visão Térmica",
    "category": "geral",
    "summary": "Ignora penalidade por camuflagem",
    "description": "Ignora penalidade por camuflagem",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "pe-de-cabra",
    "name": "Pé de Cabra",
    "category": "geral",
    "summary": "Cat. 0 · 1 espaço(s)",
    "description": "Equipamento geral (categoria 0).",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "pistola-de-dardos",
    "name": "Pistola de Dardos",
    "category": "geral",
    "summary": "Cat. I · 1 espaço(s)",
    "description": "Equipamento geral (categoria I).",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "pistola-sinalizadora",
    "name": "Pistola Sinalizadora",
    "category": "geral",
    "summary": "Cat. 0 · 1 espaço(s)",
    "description": "Equipamento geral (categoria 0).",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "soqueira",
    "name": "Soqueira",
    "category": "geral",
    "summary": "+1 dano desarmado letal",
    "description": "+1 dano desarmado letal",
    "meta": {
      "categoria": "0",
      "espacos": 1
    }
  },
  {
    "id": "spray-de-pimenta",
    "name": "Spray de Pimenta",
    "category": "geral",
    "summary": "Cat. I · 1 espaço(s)",
    "description": "Equipamento geral (categoria I).",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "taser",
    "name": "Taser",
    "category": "geral",
    "summary": "Cat. I · 1 espaço(s)",
    "description": "Equipamento geral (categoria I).",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "traje-hazmat",
    "name": "Traje Hazmat",
    "category": "geral",
    "summary": "RD químico 10",
    "description": "RD químico 10",
    "meta": {
      "categoria": "I",
      "espacos": 2
    }
  },
  {
    "id": "componentes-ritualisticos",
    "name": "Componentes Ritualísticos",
    "category": "geral",
    "summary": "Necessários para rituais (exceto Medo)",
    "description": "Necessários para rituais (exceto Medo)",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "amarras-de-elemento",
    "name": "Amarras de (Elemento)",
    "category": "geral",
    "summary": "Cat. I · 1 espaço(s)",
    "description": "Equipamento geral (categoria I).",
    "meta": {
      "categoria": "I",
      "espacos": 1
    }
  },
  {
    "id": "camera-de-aura-paranormal",
    "name": "Câmera de Aura Paranormal",
    "category": "geral",
    "summary": "Cat. II · 1 espaço(s)",
    "description": "Equipamento geral (categoria II).",
    "meta": {
      "categoria": "II",
      "espacos": 1
    }
  },
  {
    "id": "maldicao-antielemento-arma",
    "name": "Maldição Antielemento (arma)",
    "category": "amaldicoados",
    "summary": "Conhecimento; +4d8 vs criaturas de um elemento",
    "description": "Gaste 2 PE ao acertar para +4d8 de dano contra criaturas do elemento escolhido.",
    "meta": {
      "tags": [
        "amaldiçoado"
      ]
    }
  },
  {
    "id": "maldicao-ritualistica-arma",
    "name": "Maldição Ritualística (arma)",
    "category": "amaldicoados",
    "summary": "Conhecimento; armazena ritual em arma",
    "description": "Armazena um ritual de alvo ou área e descarrega ao acertar ataque.",
    "meta": {
      "tags": [
        "amaldiçoado"
      ]
    }
  },
  {
    "id": "maldicao-empuxo-arma",
    "name": "Maldição Empuxo (arma)",
    "category": "amaldicoados",
    "summary": "Energia; arremesso sobrenatural",
    "description": "+1 dado de dano ao arremessar; arma volta ao portador.",
    "meta": {
      "tags": [
        "amaldiçoado"
      ]
    }
  },
  {
    "id": "maldicao-lancinante-arma",
    "name": "Maldição Lancinante (arma)",
    "category": "amaldicoados",
    "summary": "Sangue; +1d8 Sangue (× crítico)",
    "description": "Ferimentos terríveis com dano de Sangue adicional.",
    "meta": {
      "tags": [
        "amaldiçoado"
      ]
    }
  },
  {
    "id": "maldicao-abascanta-protecao",
    "name": "Maldição Abascanta (proteção)",
    "category": "amaldicoados",
    "summary": "Conhecimento; reflete ritual",
    "description": "+5 vs rituais; 1×/cena pode refletir ritual de volta ao conjurador.",
    "meta": {
      "tags": [
        "amaldiçoado"
      ]
    }
  },
  {
    "id": "maldicao-regenerativa-protecao",
    "name": "Maldição Regenerativa (proteção)",
    "category": "amaldicoados",
    "summary": "Sangue; RD 10 Sangue",
    "description": "Resistência a Sangue 10; 1 PE para curar 1d12 PV.",
    "meta": {
      "tags": [
        "amaldiçoado"
      ]
    }
  }
]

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
