import { ORIGINS } from './ordemParanormalRules.js'

export const ABILITY_SOURCES = [{ id: 'ordem', label: 'ORDEM PARANORMAL' }]

export const ABILITY_CATEGORIES = [
  {
    id: 'combatente',
    label: 'Combatente',
    subs: [
      { id: 'poderes-combatente', label: 'Poderes de Combatente' },
      { id: 'trilha-aniquilador', label: 'Aniquilador' },
      { id: 'trilha-comandante', label: 'Comandante de Campo' },
      { id: 'trilha-guerreiro', label: 'Guerreiro' },
      { id: 'trilha-operacoes', label: 'Operações Especiais' },
      { id: 'trilha-tropa', label: 'Tropa de Choque' },
      { id: 'classe-combatente', label: 'Habilidades de Classe' }
    ]
  },
  {
    id: 'especialista',
    label: 'Especialista',
    subs: [
      { id: 'poderes-especialista', label: 'Poderes de Especialista' },
      { id: 'trilha-atirador', label: 'Atirador de Elite' },
      { id: 'trilha-infiltrador', label: 'Infiltrador' },
      { id: 'trilha-medico', label: 'Médico de Campo' },
      { id: 'trilha-negociador', label: 'Negociador' },
      { id: 'trilha-tecnico', label: 'Técnico' },
      { id: 'classe-especialista', label: 'Habilidades de Classe' }
    ]
  },
  {
    id: 'ocultista',
    label: 'Ocultista',
    subs: [
      { id: 'poderes-ocultista', label: 'Poderes de Ocultista' },
      { id: 'trilha-conduite', label: 'Conduíte' },
      { id: 'trilha-flagelador', label: 'Flagelador' },
      { id: 'trilha-graduado', label: 'Graduado' },
      { id: 'trilha-intuitivo', label: 'Intuitivo' },
      { id: 'trilha-lamina', label: 'Lâmina Paranormal' },
      { id: 'classe-ocultista', label: 'Habilidades de Classe' }
    ]
  },
  {
    id: 'origens',
    label: 'Origens',
    subs: [{ id: 'habilidades-origem', label: 'Habilidades de Origem' }]
  }
]

const C = {
  combatente: 'combatente',
  especialista: 'especialista',
  ocultista: 'ocultista',
  origens: 'origens'
}

const RAW_ABILITIES = [
  // —— Combatente: poderes ——
  {
    id: 'armamento-pesado',
    name: 'Armamento Pesado',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'For 2',
    description:
      'Você recebe proficiência com armas pesadas.'
  },
  {
    id: 'artista-marcial-combatente',
    name: 'Artista Marcial',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    description:
      'Seus ataques desarmados causam 1d6 pontos de dano, podem causar dano letal e se tornam ágeis (veja p. 59). Em NEX 35%, o dano aumenta para 1d8 e, em NEX 70%, para 1d10.'
  },
  {
    id: 'ataque-de-oportunidade',
    name: 'Ataque de Oportunidade',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    description:
      'Sempre que um ser sair voluntariamente de um espaço adjacente ao seu, você pode gastar uma reação e 1 PE para fazer um ataque corpo a corpo contra ele.'
  },
  {
    id: 'combater-com-duas-armas',
    name: 'Combater com Duas Armas',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'Agi 3, treinado em Luta ou Pontaria',
    description:
      'Se estiver empunhando duas armas (e pelo menos uma for leve) e fizer a ação agredir, você pode fazer dois ataques, um com cada arma. Se fizer isso, sofre –1d20 em todos os testes de ataque até o seu próximo turno.'
  },
  {
    id: 'combate-defensivo',
    name: 'Combate Defensivo',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'Int 2',
    description:
      'Quando usa a ação agredir, você pode combater defensivamente. Se fizer isso, até seu próximo turno, sofre –1d20 em todos os testes de ataque, mas recebe +5 na Defesa.'
  },
  {
    id: 'golpe-demolidor',
    name: 'Golpe Demolidor',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'For 2, treinado em Luta',
    description:
      'Quando usa a manobra quebrar ou ataca um objeto, você pode gastar 1 PE para causar dois dados de dano extra do mesmo tipo de sua arma.'
  },
  {
    id: 'golpe-pesado',
    name: 'Golpe Pesado',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    description:
      'Enquanto estiver empunhando uma arma corpo a corpo, o dano dela aumenta em mais um dado do mesmo tipo.'
  },
  {
    id: 'incansavel-combatente',
    name: 'Incansável',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    description:
      'Uma vez por cena, você pode gastar 2 PE para fazer uma ação de investigação adicional, mas deve usar Força ou Agilidade como atributo-base do teste.'
  },
  {
    id: 'presteza-atletica',
    name: 'Presteza Atlética',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    description:
      'Quando faz um teste de facilitar a investigação, você pode gastar 1 PE para usar Força ou Agilidade no lugar do atributo-base da perícia. Se passar no teste, o próximo aliado que usar seu bônus também recebe +1d20 no teste.'
  },
  {
    id: 'protecao-pesada-poder',
    name: 'Proteção Pesada',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'NEX 30%',
    description: 'Você recebe proficiência com proteções pesadas.'
  },
  {
    id: 'reflexos-defensivos',
    name: 'Reflexos Defensivos',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'Agi 2',
    description: 'Você recebe +2 em Defesa e em testes de resistência.'
  },
  {
    id: 'saque-rapido',
    name: 'Saque Rápido',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'treinado em Iniciativa',
    description:
      'Você pode sacar ou guardar itens como uma ação livre (em vez de ação de movimento). Além disso, caso esteja usando a regra opcional de contagem de munição, uma vez por rodada pode recarregar uma arma de disparo como uma ação livre.'
  },
  {
    id: 'segurar-o-gatilho',
    name: 'Segurar o Gatilho',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'NEX 60%',
    description:
      'Sempre que acerta um ataque com uma arma de fogo, pode fazer outro ataque com a mesma arma contra o mesmo alvo, pagando 2 PE por cada ataque já realizado no turno. Ou seja, pode fazer o primeiro ataque extra gastando 2 PE e, se acertar, pode fazer um segundo ataque extra gastando mais 4 PE e assim por diante, até errar um ataque ou atingir o limite de seus PE por rodada.'
  },
  {
    id: 'sentido-tatico',
    name: 'Sentido Tático',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'Int 2, treinado em Percepção e Tática',
    description:
      'Você pode gastar uma ação de movimento e 2 PE para analisar o ambiente. Se fizer isso, recebe um bônus em Defesa e em testes de resistência igual ao seu Intelecto até o final da cena.'
  },
  {
    id: 'tanque-de-guerra',
    name: 'Tanque de Guerra',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'Proteção Pesada',
    description:
      'Se estiver usando uma proteção pesada, a Defesa e a resistência a dano que ela fornece aumentam em +2.'
  },
  {
    id: 'tiro-certeiro',
    name: 'Tiro Certeiro',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    prereq: 'treinado em Pontaria',
    description:
      'Se estiver usando uma arma de disparo, você soma sua Agilidade nas rolagens de dano e ignora a penalidade contra alvos envolvidos em combate corpo a corpo (mesmo se não usar a ação mirar).'
  },
  {
    id: 'tiro-de-cobertura',
    name: 'Tiro de Cobertura',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    description:
      'Você pode gastar uma ação padrão e 1 PE para disparar uma arma de fogo na direção de um ser no alcance da arma para forçá-lo a se proteger. Faça um teste de Pontaria contra a Vontade do alvo. Se vencer, até o início do seu próximo turno o alvo não pode sair do lugar onde está e sofre –5 em testes de ataque. A critério do mestre, o alvo recebe +5 no teste de Vontade se estiver em um lugar extremamente perigoso, como uma casa em chamas ou um barco afundando. Este é um efeito de medo.'
  },
  {
    id: 'transcender-combatente',
    name: 'Transcender',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    description:
      'Escolha um poder paranormal (veja a página 114). Você recebe o poder escolhido, mas não ganha Sanidade neste aumento de NEX. Você pode escolher este poder várias vezes.'
  },
  {
    id: 'treinamento-em-pericia-combatente',
    name: 'Treinamento em Perícia',
    category: C.combatente,
    subcategory: 'poderes-combatente',
    description:
      'Escolha duas perícias. Você se torna treinado nessas perícias. A partir de NEX 35%, você pode escolher perícias nas quais já é treinado para se tornar veterano. A partir de NEX 70%, pode escolher perícias nas quais já é veterano para se tornar expert. Você pode escolher este poder várias vezes.'
  },

  // —— Combatente: classe ——
  {
    id: 'ataque-especial',
    name: 'Ataque Especial',
    category: C.combatente,
    subcategory: 'classe-combatente',
    description:
      'Quando faz um ataque, você pode gastar 2 PE para receber +5 no teste de ataque ou na rolagem de dano. Conforme avança de NEX, você pode gastar +1 PE para receber mais bônus de +5 (veja a Tabela 1.3). Você pode aplicar cada bônus de +5 em ataque ou dano. Por exemplo, em NEX 55%, você pode gastar 4 PE para receber +5 no teste de ataque e +10 na rolagem de dano.'
  },
  {
    id: 'aumento-de-atributo-combatente',
    name: 'Aumento de Atributo',
    category: C.combatente,
    subcategory: 'classe-combatente',
    description:
      'Em NEX 20%, e novamente em NEX 50%, 80% e 95%, aumente um atributo a sua escolha em +1. Você não pode aumentar um atributo além de 5 desta forma.'
  },
  {
    id: 'grau-de-treinamento-combatente',
    name: 'Grau de Treinamento',
    category: C.combatente,
    subcategory: 'classe-combatente',
    description:
      'Em NEX 35%, e novamente em NEX 70%, escolha um número de perícias treinadas igual a 2 + Int. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).'
  },
  {
    id: 'versatilidade-combatente',
    name: 'Versatilidade',
    category: C.combatente,
    subcategory: 'classe-combatente',
    description:
      'Em NEX 50%, escolha entre receber um poder de combatente ou o primeiro poder de uma trilha de combatente que não a sua.'
  },

  // —— Combatente: trilhas ——
  {
    id: 'aniquilador-a-favorita',
    name: 'A Favorita (NEX 10%)',
    category: C.combatente,
    subcategory: 'trilha-aniquilador',
    description:
      'Escolha uma arma para ser sua favorita, como katana ou fuzil de assalto. A categoria da arma escolhida é reduzida em I.'
  },
  {
    id: 'aniquilador-tecnica-secreta',
    name: 'Técnica Secreta (NEX 40%)',
    category: C.combatente,
    subcategory: 'trilha-aniquilador',
    description:
      'A categoria da arma favorita passa a ser reduzida em II. Quando faz um ataque com ela, você pode gastar 2 PE para executar um dos efeitos abaixo como parte do ataque. Você pode adicionar mais efeitos gastando +2 PE por efeito adicional. Amplo: o ataque pode atingir um alvo adicional em seu alcance e adjacente ao original (use o mesmo teste de ataque para ambos). Destruidor: aumenta o multiplicador de crítico da arma em +1.'
  },
  {
    id: 'aniquilador-tecnica-sublime',
    name: 'Técnica Sublime (NEX 65%)',
    category: C.combatente,
    subcategory: 'trilha-aniquilador',
    description:
      'Você adiciona os seguintes efeitos à lista de sua Técnica Secreta: Letal — aumenta a margem de ameaça em +2 (pode escolher duas vezes para +5). Perfurante — ignora até 5 pontos de resistência a dano de qualquer tipo do alvo.'
  },
  {
    id: 'aniquilador-maquina-de-matar',
    name: 'Máquina de Matar (NEX 99%)',
    category: C.combatente,
    subcategory: 'trilha-aniquilador',
    description:
      'A categoria da arma favorita passa a ser reduzida em III, ela recebe +2 na margem de ameaça e seu dano aumenta em um dado do mesmo tipo.'
  },
  {
    id: 'comandante-inspirar-confianca',
    name: 'Inspirar Confiança (NEX 10%)',
    category: C.combatente,
    subcategory: 'trilha-comandante',
    description:
      'Sua liderança inspira seus aliados. Você pode gastar uma reação e 2 PE para fazer um aliado em alcance curto rolar novamente um teste recém realizado.'
  },
  {
    id: 'comandante-estrategista',
    name: 'Estrategista (NEX 40%)',
    category: C.combatente,
    subcategory: 'trilha-comandante',
    description:
      'Você pode direcionar aliados em alcance curto. Gaste uma ação padrão e 1 PE por aliado que quiser direcionar (limitado pelo seu Intelecto). No próximo turno dos aliados afetados, eles ganham uma ação de movimento adicional.'
  },
  {
    id: 'comandante-brecha-na-guarda',
    name: 'Brecha na Guarda (NEX 65%)',
    category: C.combatente,
    subcategory: 'trilha-comandante',
    description:
      'Uma vez por rodada, quando um aliado causar dano em um inimigo que esteja em seu alcance curto, você pode gastar uma reação e 2 PE para que você ou outro aliado em alcance curto faça um ataque adicional contra o mesmo inimigo. Além disso, o alcance de Inspirar Confiança e Estrategista aumenta para médio.'
  },
  {
    id: 'comandante-oficial-comandante',
    name: 'Oficial Comandante (NEX 99%)',
    category: C.combatente,
    subcategory: 'trilha-comandante',
    description:
      'Você pode gastar uma ação padrão e 5 PE para que cada aliado que você possa ver em alcance médio receba uma ação padrão adicional no próximo turno dele.'
  },
  {
    id: 'guerreiro-tecnica-letal',
    name: 'Técnica Letal (NEX 10%)',
    category: C.combatente,
    subcategory: 'trilha-guerreiro',
    description:
      'Você recebe um aumento de +2 na margem de ameaça com todos os seus ataques corpo a corpo.'
  },
  {
    id: 'guerreiro-revidar',
    name: 'Revidar (NEX 40%)',
    category: C.combatente,
    subcategory: 'trilha-guerreiro',
    description:
      'Sempre que bloquear um ataque, você pode gastar uma reação e 2 PE para fazer um ataque corpo a corpo no inimigo que o atacou.'
  },
  {
    id: 'guerreiro-forca-opressora',
    name: 'Força Opressora (NEX 65%)',
    category: C.combatente,
    subcategory: 'trilha-guerreiro',
    description:
      'Quando acerta um ataque corpo a corpo, você pode gastar 1 PE para realizar uma manobra derrubar ou empurrar contra o alvo do ataque como ação livre. Se escolher empurrar, recebe um bônus de +5 para cada 10 pontos de dano que causou no alvo. Se escolher derrubar e vencer no teste oposto, você pode gastar 1 PE para fazer um ataque adicional contra o alvo caído.'
  },
  {
    id: 'guerreiro-potencia-maxima',
    name: 'Potência Máxima (NEX 99%)',
    category: C.combatente,
    subcategory: 'trilha-guerreiro',
    description:
      'Quando usa seu Ataque Especial com armas corpo a corpo, todos os bônus numéricos são dobrados. Por exemplo, se usar 5 PE para receber +5 no ataque e +15 no dano, você recebe +10 no ataque e +30 no dano.'
  },
  {
    id: 'operacoes-iniciativa-aprimorada',
    name: 'Iniciativa Aprimorada (NEX 10%)',
    category: C.combatente,
    subcategory: 'trilha-operacoes',
    description:
      'Você recebe +5 em Iniciativa e uma ação de movimento adicional na primeira rodada.'
  },
  {
    id: 'operacoes-ataque-extra',
    name: 'Ataque Extra (NEX 40%)',
    category: C.combatente,
    subcategory: 'trilha-operacoes',
    description:
      'Uma vez por rodada, quando faz um ataque, você pode gastar 2 PE para fazer um ataque adicional.'
  },
  {
    id: 'operacoes-surto-de-adrenalina',
    name: 'Surto de Adrenalina (NEX 65%)',
    category: C.combatente,
    subcategory: 'trilha-operacoes',
    description:
      'Uma vez por rodada, você pode gastar 5 PE para realizar uma ação padrão ou de movimento adicional.'
  },
  {
    id: 'operacoes-sempre-alerta',
    name: 'Sempre Alerta (NEX 99%)',
    category: C.combatente,
    subcategory: 'trilha-operacoes',
    description:
      'Você recebe uma ação padrão adicional no início de cada cena de combate.'
  },
  {
    id: 'tropa-casca-grossa',
    name: 'Casca Grossa (NEX 10%)',
    category: C.combatente,
    subcategory: 'trilha-tropa',
    description:
      'Você recebe +1 PV para cada 5% de NEX e, quando faz um bloqueio, soma seu Vigor na resistência a dano recebida.'
  },
  {
    id: 'tropa-cai-dentro',
    name: 'Cai Dentro (NEX 40%)',
    category: C.combatente,
    subcategory: 'trilha-tropa',
    description:
      'Sempre que um oponente em alcance curto ataca um de seus aliados, você pode gastar uma reação e 1 PE para fazer com que esse oponente faça um teste de Vontade (DT Vig). Se falhar, o oponente deve atacar você em vez de seu aliado. Este poder só funciona se você puder ser efetivamente atacado e estiver no alcance do ataque. Um oponente que passe no teste de Vontade não pode ser afetado por Cai Dentro até o final da cena.'
  },
  {
    id: 'tropa-duro-de-matar',
    name: 'Duro de Matar (NEX 65%)',
    category: C.combatente,
    subcategory: 'trilha-tropa',
    description:
      'Ao sofrer dano não paranormal, você pode gastar uma reação e 2 PE para reduzir esse dano à metade. Em NEX 85%, você pode usar esta habilidade para reduzir dano paranormal.'
  },
  {
    id: 'tropa-inquebravel',
    name: 'Inquebrável (NEX 99%)',
    category: C.combatente,
    subcategory: 'trilha-tropa',
    description:
      'Enquanto estiver machucado, você recebe +5 na Defesa e resistência a dano 5. Enquanto estiver morrendo, em vez do normal, você não fica indefeso e ainda pode realizar ações. Você ainda segue as regras de morte normalmente.'
  },

  // —— Especialista: poderes ——
  {
    id: 'artista-marcial-especialista',
    name: 'Artista Marcial',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Seus ataques desarmados causam 1d6 pontos de dano, podem causar dano letal e contam como armas ágeis. Em NEX 35%, o dano aumenta para 1d8 e, em NEX 70%, para 1d10.'
  },
  {
    id: 'balistica-avancada',
    name: 'Balística Avançada',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Você recebe proficiência com armas táticas de fogo e +2 em rolagens de dano com armas de fogo.'
  },
  {
    id: 'conhecimento-aplicado',
    name: 'Conhecimento Aplicado',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    prereq: 'Int 2',
    description:
      'Quando faz um teste de perícia (exceto Luta e Pontaria), você pode gastar 2 PE para mudar o atributo-base da perícia para Int.'
  },
  {
    id: 'hacker-especialista',
    name: 'Hacker',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    prereq: 'treinado em Tecnologia',
    description:
      'Você recebe +5 em testes de Tecnologia para invadir sistemas e diminui o tempo necessário para hackear qualquer sistema para uma ação completa.'
  },
  {
    id: 'maos-rapidas',
    name: 'Mãos Rápidas',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    prereq: 'Agi 3, treinado em Crime',
    description:
      'Ao fazer um teste de Crime, você pode pagar 1 PE para fazê-lo como uma ação livre.'
  },
  {
    id: 'mochila-de-utilidades',
    name: 'Mochila de Utilidades',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Um item a sua escolha (exceto armas) conta como uma categoria abaixo e ocupa 1 espaço a menos.'
  },
  {
    id: 'movimento-tatico',
    name: 'Movimento Tático',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    prereq: 'treinado em Atletismo',
    description:
      'Você pode gastar 1 PE para ignorar a penalidade em deslocamento por terreno difícil e por escalar até o final do turno.'
  },
  {
    id: 'na-trilha-certa',
    name: 'Na Trilha Certa',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Sempre que tiver sucesso em um teste para procurar pistas, você pode gastar 1 PE para receber +1d20 no próximo teste. Os custos e os bônus são cumulativos (se passar num segundo teste, pode pagar 2 PE para receber um total de +2d20 no próximo teste, e assim por diante).'
  },
  {
    id: 'nerd',
    name: 'Nerd',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Você é um repositório de conhecimento útil (e inútil). Uma vez por cena, pode gastar 2 PE para fazer um teste de Atualidades (DT 20). Se passar, recebe uma informação útil para essa cena (se for uma investigação, uma dica para uma pista; se for um combate, uma fraqueza de um inimigo, e assim por diante). A fonte da informação pode ser desde um livro antigo que você leu na biblioteca até um episódio de sua série de ficção favorita.'
  },
  {
    id: 'ninja-urbano',
    name: 'Ninja Urbano',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Você recebe proficiência com armas táticas de ataque corpo a corpo e de disparo (exceto de fogo) e +2 em rolagens de dano com armas de corpo a corpo e de disparo.'
  },
  {
    id: 'pensamento-agil',
    name: 'Pensamento Ágil',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Uma vez por rodada, durante uma cena de investigação, você pode gastar 2 PE para fazer uma ação de procurar pistas adicional.'
  },
  {
    id: 'perito-em-explosivos',
    name: 'Perito em Explosivos',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Você soma seu Intelecto na DT para resistir aos seus explosivos e pode excluir dos efeitos da explosão um número de alvos igual ao seu valor de Intelecto.'
  },
  {
    id: 'primeira-impressao',
    name: 'Primeira Impressão',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Você recebe +2d20 no primeiro teste de Diplomacia, Enganação, Intimidação ou Intuição que fizer em uma cena.'
  },
  {
    id: 'transcender-especialista',
    name: 'Transcender',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Escolha um poder paranormal (veja a página 114). Você recebe o poder escolhido, mas não ganha Sanidade neste aumento de NEX. Você pode escolher este poder várias vezes.'
  },
  {
    id: 'treinamento-em-pericia-especialista',
    name: 'Treinamento em Perícia',
    category: C.especialista,
    subcategory: 'poderes-especialista',
    description:
      'Escolha duas perícias. Você se torna treinado nessas perícias. A partir de NEX 35%, você pode escolher perícias nas quais já é treinado para se tornar veterano. A partir de NEX 70%, pode escolher perícias nas quais já é veterano para se tornar expert. Você pode escolher este poder várias vezes.'
  },

  // —— Especialista: classe ——
  {
    id: 'ecletico',
    name: 'Eclético',
    category: C.especialista,
    subcategory: 'classe-especialista',
    description:
      'Quando faz um teste de uma perícia, você pode gastar 2 PE para receber os benefícios de ser treinado nesta perícia.'
  },
  {
    id: 'perito',
    name: 'Perito',
    category: C.especialista,
    subcategory: 'classe-especialista',
    description:
      'Escolha duas perícias nas quais você é treinado (exceto Luta e Pontaria). Quando faz um teste de uma dessas perícias, você pode gastar 2 PE para somar +1d6 no resultado do teste. Conforme avança de NEX, você pode gastar +1 PE para aumentar o dado de bônus (veja a Tabela 1.4). Por exemplo, em NEX 55%, pode gastar 4 PE para receber +1d10 no teste.'
  },
  {
    id: 'engenhosidade',
    name: 'Engenhosidade',
    category: C.especialista,
    subcategory: 'classe-especialista',
    description:
      'Em NEX 40%, quando usa sua habilidade Eclético, você pode gastar 2 PE adicionais para receber os benefícios de ser veterano na perícia. Em NEX 75%, pode gastar 4 PE adicionais para receber os benefícios de ser expert na perícia.'
  },
  {
    id: 'aumento-de-atributo-especialista',
    name: 'Aumento de Atributo',
    category: C.especialista,
    subcategory: 'classe-especialista',
    description:
      'Em NEX 20%, e novamente em NEX 50%, 80% e 95%, aumente um atributo a sua escolha em +1. Você não pode aumentar um atributo além de 5 desta forma.'
  },
  {
    id: 'grau-de-treinamento-especialista',
    name: 'Grau de Treinamento',
    category: C.especialista,
    subcategory: 'classe-especialista',
    description:
      'Em NEX 35%, e novamente em NEX 70%, escolha um número de perícias treinadas igual a 5 + Int. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).'
  },
  {
    id: 'versatilidade-especialista',
    name: 'Versatilidade',
    category: C.especialista,
    subcategory: 'classe-especialista',
    description:
      'Em NEX 50%, escolha entre receber um poder de especialista ou o primeiro poder de uma trilha de especialista que não a sua.'
  },

  // —— Especialista: trilhas ——
  {
    id: 'atirador-mira-de-elite',
    name: 'Mira de Elite (NEX 10%)',
    category: C.especialista,
    subcategory: 'trilha-atirador',
    description:
      'Você recebe proficiência com armas de fogo que usam balas longas e soma seu Intelecto em rolagens de dano com essas armas.'
  },
  {
    id: 'atirador-disparo-letal',
    name: 'Disparo Letal (NEX 40%)',
    category: C.especialista,
    subcategory: 'trilha-atirador',
    description:
      'Quando faz a ação mirar você pode gastar 1 PE para aumentar em +2 a margem de ameaça do próximo ataque que fizer até o final de seu próximo turno.'
  },
  {
    id: 'atirador-disparo-impactante',
    name: 'Disparo Impactante (NEX 65%)',
    category: C.especialista,
    subcategory: 'trilha-atirador',
    description:
      'Quando ataca com uma arma de fogo, você pode gastar 2 PE e, em vez de causar dano, fazer uma manobra entre derrubar, desarmar, empurrar ou quebrar.'
  },
  {
    id: 'atirador-atirar-para-matar',
    name: 'Atirar para Matar (NEX 99%)',
    category: C.especialista,
    subcategory: 'trilha-atirador',
    description:
      'Quando faz um acerto crítico com uma arma de fogo, você causa dano máximo, sem precisar rolar dados.'
  },
  {
    id: 'infiltrador-ataque-furtivo',
    name: 'Ataque Furtivo (NEX 10%)',
    category: C.especialista,
    subcategory: 'trilha-infiltrador',
    description:
      'Você sabe atingir os pontos vitais de um inimigo distraído. Uma vez por rodada, quando atinge um alvo desprevenido com um ataque corpo a corpo ou em alcance curto, ou um alvo que você esteja flanqueando, você pode gastar 1 PE para causar +1d6 pontos de dano do mesmo tipo da arma. Em NEX 40% o dano adicional aumenta para +2d6, em NEX 65% aumenta para +3d6 e em NEX 99% aumenta para +4d6.'
  },
  {
    id: 'infiltrador-gatuno',
    name: 'Gatuno (NEX 40%)',
    category: C.especialista,
    subcategory: 'trilha-infiltrador',
    description:
      'Você recebe +5 em Atletismo e Crime e pode percorrer seu deslocamento normal quando se esconder sem penalidade (veja a perícia Furtividade).'
  },
  {
    id: 'infiltrador-assassinar',
    name: 'Assassinar (NEX 65%)',
    category: C.especialista,
    subcategory: 'trilha-infiltrador',
    description:
      'Você pode gastar uma ação de movimento e 3 PE para analisar um alvo em alcance curto. Até o fim de seu próximo turno, seu primeiro Ataque Furtivo que causar dano a ele tem seus dados de dano extras dessa habilidade dobrados. Além disso, se sofrer dano de seu ataque, o alvo fica inconsciente ou morrendo, à sua escolha (Fortitude DT Agi evita).'
  },
  {
    id: 'infiltrador-sombra-fugaz',
    name: 'Sombra Fugaz (NEX 99%)',
    category: C.especialista,
    subcategory: 'trilha-infiltrador',
    description:
      'Quando faz um teste de Furtividade após atacar ou fazer outra ação chamativa, você pode gastar 3 PE para não sofrer a penalidade de –3d20 no teste.'
  },
  {
    id: 'medico-paramedico',
    name: 'Paramédico (NEX 10%)',
    category: C.especialista,
    subcategory: 'trilha-medico',
    description:
      'Para escolher esta trilha, você precisa ser treinado em Medicina. Para usar as habilidades desta trilha, você precisa possuir um kit de medicina. Você pode usar uma ação padrão e 2 PE para curar 2d10 pontos de vida de si mesmo ou de um aliado adjacente. Você pode curar +1d10 PV respectivamente em NEX 40%, 65% e 99%, gastando +1 PE por dado adicional de cura.'
  },
  {
    id: 'medico-equipe-de-trauma',
    name: 'Equipe de Trauma (NEX 40%)',
    category: C.especialista,
    subcategory: 'trilha-medico',
    description:
      'Você pode usar uma ação padrão e 2 PE para remover uma condição negativa (exceto morrendo) de um aliado adjacente.'
  },
  {
    id: 'medico-resgate',
    name: 'Resgate (NEX 65%)',
    category: C.especialista,
    subcategory: 'trilha-medico',
    description:
      'Uma vez por rodada, se estiver em alcance curto de um aliado machucado ou morrendo, você pode se aproximar do aliado com uma ação livre (desde que seja capaz de fazê-lo usando seu deslocamento normal). Além disso, sempre que curar PV ou remover condições do aliado, você e o aliado recebem +5 na Defesa até o início de seu próximo turno. Por fim, para você, o total de espaços ocupados por carregar um personagem é reduzido pela metade.'
  },
  {
    id: 'medico-reanimacao',
    name: 'Reanimação (NEX 99%)',
    category: C.especialista,
    subcategory: 'trilha-medico',
    description:
      'Uma vez por cena, você pode gastar uma ação completa e 10 PE para trazer de volta à vida um personagem que tenha morrido na mesma cena (exceto morte por dano massivo).'
  },
  {
    id: 'negociador-eloquencia',
    name: 'Eloquência (NEX 10%)',
    category: C.especialista,
    subcategory: 'trilha-negociador',
    description:
      'Você pode usar uma ação completa e 1 PE por alvo em alcance curto para afetar outras pessoas com sua fala. Faça um teste de Diplomacia, Enganação ou Intimidação contra a Vontade dos alvos. Se você vencer, os alvos ficam fascinados enquanto você se concentrar (uma ação padrão por rodada). Um alvo hostil ou que esteja envolvido em combate recebe +5 em seu teste de resistência e tem direito a um novo teste por rodada, sempre que você se concentrar. Uma pessoa que passar no teste fica imune a este efeito por um dia.'
  },
  {
    id: 'negociador-discurso-motivador',
    name: 'Discurso Motivador (NEX 40%)',
    category: C.especialista,
    subcategory: 'trilha-negociador',
    description:
      'Você pode gastar uma ação padrão e 4 PE para inspirar seus aliados com suas palavras. Você e todos os seus aliados em alcance curto ganham +1d20 em testes de perícia até o fim da cena. A partir de NEX 65%, você pode gastar 8 PE para fornecer um bônus total de +2d20.'
  },
  {
    id: 'negociador-eu-conheco-um-cara',
    name: 'Eu Conheço um Cara (NEX 65%)',
    category: C.especialista,
    subcategory: 'trilha-negociador',
    description:
      'Uma vez por missão, você pode ativar sua rede de contatos para pedir um favor, como por exemplo trocar todo o equipamento do seu grupo (como se tivesse uma segunda fase de preparação de missão), conseguir um local de descanso ou mesmo ser resgatado de uma cena. O mestre tem a palavra final de quando é possível usar essa habilidade e quais favores podem ser obtidos.'
  },
  {
    id: 'negociador-truque-de-mestre',
    name: 'Truque de Mestre (NEX 99%)',
    category: C.especialista,
    subcategory: 'trilha-negociador',
    description:
      'Acostumado a uma vida de fingimento e manipulação, você pode gastar 5 PE para simular o efeito de qualquer habilidade que você tenha visto um de seus aliados usar durante a cena. Você ignora os pré-requisitos da habilidade, mas ainda precisa pagar todos os seus custos, incluindo ações, PE e materiais, e ela usa os seus parâmetros de jogo, como se você estivesse usando a habilidade em questão.'
  },
  {
    id: 'tecnico-inventario-otimizado',
    name: 'Inventário Otimizado (NEX 10%)',
    category: C.especialista,
    subcategory: 'trilha-tecnico',
    description:
      'Você soma seu Intelecto à sua Força para calcular sua capacidade de carga. Por exemplo, se você tem Força 1 e Intelecto 3, seu inventário tem 20 espaços.'
  },
  {
    id: 'tecnico-remendao',
    name: 'Remendão (NEX 40%)',
    category: C.especialista,
    subcategory: 'trilha-tecnico',
    description:
      'Você pode gastar uma ação completa e 1 PE para remover a condição quebrado de um equipamento adjacente até o final da cena. Além disso, qualquer equipamento geral tem sua categoria reduzida em I para você.'
  },
  {
    id: 'tecnico-improvisar',
    name: 'Improvisar (NEX 65%)',
    category: C.especialista,
    subcategory: 'trilha-tecnico',
    description:
      'Você pode improvisar equipamentos com materiais ao seu redor. Escolha um equipamento geral e gaste uma ação completa e 2 PE, mais 2 PE por categoria do item escolhido. Você cria uma versão funcional do equipamento, que segue suas regras de espaço e categoria como normal. Ao final da cena, seu equipamento improvisado se torna inútil.'
  },
  {
    id: 'tecnico-preparado-para-tudo',
    name: 'Preparado para Tudo (NEX 99%)',
    category: C.especialista,
    subcategory: 'trilha-tecnico',
    description:
      'Você sempre tem o que precisa para qualquer situação. Sempre que precisar de um item qualquer (exceto armas), pode gastar uma ação de movimento e 3 PE por categoria do item para lembrar que colocou ele no fundo da bolsa. Depois de encontrado, o item segue normalmente as regras de inventário.'
  },

  // —— Ocultista: poderes ——
  {
    id: 'camuflar-ocultismo',
    name: 'Camuflar Ocultismo',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Você pode gastar uma ação livre para esconder símbolos e sigilos que estejam desenhados ou gravados em objetos ou em sua pele, tornando-os invisíveis para outras pessoas além de você mesmo. Além disso, quando lança um ritual, pode gastar +2 PE para lançá-lo sem usar componentes ritualísticos e sem gesticular (o que permite conjurar um ritual com as mãos presas), usando apenas concentração. Outros seres só perceberão que você lançou um ritual se passarem num teste de Ocultismo (DT 25).'
  },
  {
    id: 'criar-selo',
    name: 'Criar Selo',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Você sabe fabricar selos paranormais de rituais que conheça (veja a página 151). Fabricar um selo gasta uma ação de interlúdio e um número de PE iguais ao custo de conjurar o ritual. Você pode ter um número máximo de selos criados ao mesmo tempo igual à sua Presença.'
  },
  {
    id: 'envolto-em-misterio',
    name: 'Envolto em Mistério',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Sua aparência e postura assombrosas o permitem manipular e assustar pessoas ignorantes ou supersticiosas. O mestre define o que exatamente você pode fazer e quem se encaixa nessa descrição. Como regra geral, você recebe +5 em Enganação e Intimidação contra pessoas não treinadas em Ocultismo.'
  },
  {
    id: 'especialista-em-elemento',
    name: 'Especialista em Elemento',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Escolha um elemento. A DT para resistir aos seus rituais desse elemento aumenta em +2.'
  },
  {
    id: 'ferramentas-paranormais',
    name: 'Ferramentas Paranormais',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Você reduz a categoria de um item paranormal em I e pode ativar itens paranormais sem pagar seu custo em PE.'
  },
  {
    id: 'fluxo-de-poder',
    name: 'Fluxo de Poder',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    prereq: 'NEX 60%',
    description:
      'Você pode manter dois efeitos sustentados de rituais ativos ao mesmo tempo com apenas uma ação livre, pagando o custo de cada efeito separadamente.'
  },
  {
    id: 'guiado-pelo-paranormal',
    name: 'Guiado pelo Paranormal',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Uma vez por cena, você pode gastar 2 PE para fazer uma ação de investigação adicional.'
  },
  {
    id: 'identificacao-paranormal',
    name: 'Identificação Paranormal',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Você recebe +10 em testes de Ocultismo para identificar criaturas, objetos ou rituais.'
  },
  {
    id: 'improvisar-componentes',
    name: 'Improvisar Componentes',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Uma vez por cena, você pode gastar uma ação completa para fazer um teste de Investigação (DT 15). Se passar, encontra objetos que podem servir como componentes ritualísticos de um elemento à sua escolha. O mestre define se é possível usar esse poder na cena atual.'
  },
  {
    id: 'intuicao-paranormal',
    name: 'Intuição Paranormal',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Sempre que usa a ação facilitar investigação, você soma seu Intelecto ou Presença no teste (à sua escolha).'
  },
  {
    id: 'mestre-em-elemento',
    name: 'Mestre em Elemento',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    prereq: 'Especialista em Elemento no elemento escolhido, NEX 45%',
    description:
      'Escolha um elemento. O custo para lançar rituais desse elemento diminui em –1 PE.'
  },
  {
    id: 'ritual-potente',
    name: 'Ritual Potente',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    prereq: 'Int 2',
    description:
      'Você soma seu Intelecto nas rolagens de dano ou nos efeitos de cura de seus rituais.'
  },
  {
    id: 'ritual-predileto',
    name: 'Ritual Predileto',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Escolha um ritual que você conhece. Você reduz em –1 PE o custo do ritual. Essa redução se acumula com reduções fornecidas por outras fontes.'
  },
  {
    id: 'tatuagem-ritualistica',
    name: 'Tatuagem Ritualística',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Símbolos marcados em sua pele reduzem em –1 PE o custo de rituais de alcance pessoal que têm você como alvo.'
  },
  {
    id: 'transcender-ocultista',
    name: 'Transcender',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Escolha um poder paranormal (veja a página 114). Você recebe o poder escolhido, mas não ganha Sanidade neste aumento de NEX. Você pode escolher este poder várias vezes.'
  },
  {
    id: 'treinamento-em-pericia-ocultista',
    name: 'Treinamento em Perícia',
    category: C.ocultista,
    subcategory: 'poderes-ocultista',
    description:
      'Escolha duas perícias. Você se torna treinado nessas perícias. A partir de NEX 35%, você pode escolher perícias nas quais já é treinado para se tornar veterano. A partir de NEX 70%, pode escolher perícias nas quais já é veterano para se tornar expert. Você pode escolher este poder várias vezes.'
  },

  // —— Ocultista: classe ——
  {
    id: 'escolhido-pelo-outro-lado',
    name: 'Escolhido pelo Outro Lado',
    category: C.ocultista,
    subcategory: 'classe-ocultista',
    description:
      'Você teve uma experiência paranormal e foi marcado pelo Outro Lado, absorvendo o conhecimento e poder necessários para realizar rituais. Você pode lançar rituais de 1º círculo. À medida que aumenta seu NEX, pode lançar rituais de círculos maiores (2º círculo em NEX 25%, 3º círculo em NEX 55% e 4º círculo em NEX 85%). Você começa com três rituais de 1º círculo. Sempre que avança de NEX, aprende um ritual de qualquer círculo que possa lançar. Esses rituais não contam no seu limite de rituais conhecidos.'
  },
  {
    id: 'aumento-de-atributo-ocultista',
    name: 'Aumento de Atributo',
    category: C.ocultista,
    subcategory: 'classe-ocultista',
    description:
      'Em NEX 20%, e novamente em NEX 50%, 80% e 95%, aumente um atributo a sua escolha em +1. Você não pode aumentar um atributo além de 5 desta forma.'
  },
  {
    id: 'grau-de-treinamento-ocultista',
    name: 'Grau de Treinamento',
    category: C.ocultista,
    subcategory: 'classe-ocultista',
    description:
      'Em NEX 35%, e novamente em NEX 70%, escolha um número de perícias treinadas igual a 3 + Int. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).'
  },
  {
    id: 'versatilidade-ocultista',
    name: 'Versatilidade',
    category: C.ocultista,
    subcategory: 'classe-ocultista',
    description:
      'Em NEX 50%, escolha entre receber um poder de ocultista ou o primeiro poder de uma trilha de ocultista que não a sua.'
  },

  // —— Ocultista: trilhas ——
  {
    id: 'conduite-ampliar-ritual',
    name: 'Ampliar Ritual (NEX 10%)',
    category: C.ocultista,
    subcategory: 'trilha-conduite',
    description:
      'Quando lança um ritual, você pode gastar +2 PE para aumentar seu alcance em um passo (de curto para médio, de médio para longo ou de longo para extremo) ou dobrar sua área de efeito.'
  },
  {
    id: 'conduite-acelerar-ritual',
    name: 'Acelerar Ritual (NEX 40%)',
    category: C.ocultista,
    subcategory: 'trilha-conduite',
    description:
      'Uma vez por rodada, você pode aumentar o custo de um ritual em 4 PE para conjurá-lo como uma ação livre.'
  },
  {
    id: 'conduite-anular-ritual',
    name: 'Anular Ritual (NEX 65%)',
    category: C.ocultista,
    subcategory: 'trilha-conduite',
    description:
      'Quando for alvo de um ritual, você pode gastar uma quantidade de PE igual ao custo pago por esse ritual e fazer um teste oposto de Ocultismo contra o conjurador. Se vencer, você anula o ritual, cancelando todos os seus efeitos.'
  },
  {
    id: 'conduite-canalizar-o-medo',
    name: 'Canalizar o Medo (NEX 99%)',
    category: C.ocultista,
    subcategory: 'trilha-conduite',
    description: 'Você aprende o ritual Canalizar o Medo.'
  },
  {
    id: 'flagelador-poder-do-flagelo',
    name: 'Poder do Flagelo (NEX 10%)',
    category: C.ocultista,
    subcategory: 'trilha-flagelador',
    description:
      'Ao conjurar um ritual, você pode gastar seus próprios pontos de vida para pagar o custo em pontos de esforço, à taxa de 2 PV por PE pago. Pontos de vida gastos dessa forma só podem ser recuperados com descanso.'
  },
  {
    id: 'flagelador-abracar-a-dor',
    name: 'Abraçar a Dor (NEX 40%)',
    category: C.ocultista,
    subcategory: 'trilha-flagelador',
    description:
      'Sempre que sofrer dano não paranormal, você pode gastar uma reação e 2 PE para reduzir esse dano à metade.'
  },
  {
    id: 'flagelador-absorver-agonia',
    name: 'Absorver Agonia (NEX 65%)',
    category: C.ocultista,
    subcategory: 'trilha-flagelador',
    description:
      'Sempre que reduzir um ou mais inimigos a 0 PV com um ritual, você recebe uma quantidade de PE temporários igual ao círculo do ritual utilizado. Por exemplo, se ativar esse poder com um ritual de 2º círculo, receberá 2 PE.'
  },
  {
    id: 'flagelador-medo-tangivel',
    name: 'Medo Tangível (NEX 99%)',
    category: C.ocultista,
    subcategory: 'trilha-flagelador',
    description: 'Você aprende o ritual Medo Tangível.'
  },
  {
    id: 'graduado-saber-ampliado',
    name: 'Saber Ampliado (NEX 10%)',
    category: C.ocultista,
    subcategory: 'trilha-graduado',
    description:
      'Você aprende um ritual de 1º círculo. Toda vez que ganha acesso a um novo círculo, aprende um ritual adicional daquele círculo. Esses rituais não contam no seu limite de rituais.'
  },
  {
    id: 'graduado-grimorio-ritualistico',
    name: 'Grimório Ritualístico (NEX 40%)',
    category: C.ocultista,
    subcategory: 'trilha-graduado',
    description:
      'Você cria um grimório especial, que armazena rituais que sua mente não seria capaz de guardar. Você aprende uma quantidade de rituais de 1º ou 2º círculos igual ao seu Intelecto. Quando ganha acesso a um novo círculo, pode incluir um novo ritual desse círculo em seu grimório. Esses rituais não contam em seu limite de rituais conhecidos. Para conjurar um ritual armazenado em seu grimório, você precisa antes empunhar o grimório e gastar uma ação completa folheando-o para relembrar o ritual. O grimório ocupa 1 espaço em seu inventário. Se perdê-lo, você pode replicá-lo com duas ações de interlúdio.'
  },
  {
    id: 'graduado-rituais-eficientes',
    name: 'Rituais Eficientes (NEX 65%)',
    category: C.ocultista,
    subcategory: 'trilha-graduado',
    description: 'A DT para resistir a todos os seus rituais aumenta em +5.'
  },
  {
    id: 'graduado-conhecendo-o-medo',
    name: 'Conhecendo o Medo (NEX 99%)',
    category: C.ocultista,
    subcategory: 'trilha-graduado',
    description: 'Você aprende o ritual Conhecendo o Medo.'
  },
  {
    id: 'intuitivo-mente-sa',
    name: 'Mente Sã (NEX 10%)',
    category: C.ocultista,
    subcategory: 'trilha-intuitivo',
    description:
      'Você compreende melhor as entidades do Outro Lado, e passa a ser menos abalado por seus efeitos. Você recebe resistência paranormal +5 (+5 em testes de resistência contra efeitos paranormais).'
  },
  {
    id: 'intuitivo-presenca-poderosa',
    name: 'Presença Poderosa (NEX 40%)',
    category: C.ocultista,
    subcategory: 'trilha-intuitivo',
    description:
      'Sua resiliência mental faz com que você possa extrair mais do Outro Lado. Você adiciona sua Presença ao seu limite de PE por turno, mas apenas para conjurar rituais (não para DT).'
  },
  {
    id: 'intuitivo-inabalavel',
    name: 'Inabalável (NEX 65%)',
    category: C.ocultista,
    subcategory: 'trilha-intuitivo',
    description:
      'Você recebe resistência a dano mental e paranormal 10. Além disso, quando é alvo de um efeito paranormal que permite um teste de Vontade para reduzir o dano à metade, você não sofre dano algum se passar.'
  },
  {
    id: 'intuitivo-presenca-do-medo',
    name: 'Presença do Medo (NEX 99%)',
    category: C.ocultista,
    subcategory: 'trilha-intuitivo',
    description: 'Você aprende o ritual Presença do Medo.'
  },
  {
    id: 'lamina-lamina-maldita',
    name: 'Lâmina Maldita (NEX 10%)',
    category: C.ocultista,
    subcategory: 'trilha-lamina',
    description:
      'Você aprende o ritual Amaldiçoar Arma. Se já o conhece, pode gastar +1 PE quando o lança para reduzir seu tempo de conjuração para movimento. Além disso, quando conjura esse ritual, você pode usar Ocultismo, em vez de Luta ou Pontaria, para testes de ataque com a arma amaldiçoada.'
  },
  {
    id: 'lamina-gladiador-paranormal',
    name: 'Gladiador Paranormal (NEX 40%)',
    category: C.ocultista,
    subcategory: 'trilha-lamina',
    description:
      'Sempre que acerta um ataque corpo a corpo em um inimigo, você recebe 2 PE temporários. Você pode ganhar um máximo de PE temporários por cena igual ao seu limite de PE. PE temporários desaparecem no final da cena.'
  },
  {
    id: 'lamina-conjuracao-marcial',
    name: 'Conjuração Marcial (NEX 65%)',
    category: C.ocultista,
    subcategory: 'trilha-lamina',
    description:
      'Uma vez por rodada, quando você lança um ritual com execução de uma ação padrão, pode gastar 2 PE para fazer um ataque corpo a corpo como uma ação livre.'
  },
  {
    id: 'lamina-lamina-do-medo',
    name: 'Lâmina do Medo (NEX 99%)',
    category: C.ocultista,
    subcategory: 'trilha-lamina',
    description: 'Você aprende o ritual Lâmina do Medo.'
  }
]

function slugify(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const ORIGIN_ABILITIES = ORIGINS.map((origin) => {
  const raw = origin.ability || ''
  const parts = raw.split(/\s*—\s*/)
  const powerName = (parts[0] || origin.name).trim()
  const description = (parts.slice(1).join(' — ') || raw).trim()
  return {
    id: `origem-${origin.id}-${slugify(powerName)}`,
    name: `${powerName} (${origin.name})`,
    category: C.origens,
    subcategory: 'habilidades-origem',
    description
  }
})

export const ABILITIES = [...RAW_ABILITIES, ...ORIGIN_ABILITIES]

const byId = new Map(ABILITIES.map((a) => [a.id, a]))

/**
 * @param {{ category?: string, subcategory?: string, query?: string }} [filters]
 */
export function listAbilities({ category, subcategory, query } = {}) {
  const q = String(query || '')
    .trim()
    .toLowerCase()
  return ABILITIES.filter((a) => {
    if (category && a.category !== category) return false
    if (subcategory && a.subcategory !== subcategory) return false
    if (!q) return true
    const hay = `${a.name} ${a.description} ${a.prereq || ''}`.toLowerCase()
    return hay.includes(q)
  })
}

export function getAbility(id) {
  return byId.get(id) || null
}