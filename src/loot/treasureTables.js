// As fórmulas numéricas seguem Random Treasure Tables, de XP to Level 3.
// Cada dado é rolado separadamente; random permite testes determinísticos.
export function rollDice(count, sides, random = Math.random) {
  let total = 0
  for (let i = 0; i < count; i++) total += Math.floor(random() * sides) + 1
  return total
}

const individualRules = {
  Aberration: { chance: cr => cr <= 8 ? 1 : 40, dice: [2, 12], setting: [1, 2, 3] },
  Beast: { chance: 1, fixed: 1, setting: [1, 1, 2] },
  Celestial: { chance: cr => cr >= 10 ? 60 : 0, dice: [2, 10], apl: true, setting: [1, 1, 2] },
  Construct: { chance: 1, fixed: 1, setting: [1, 1, 2] },
  Dragon: { chance: 0 },
  Elemental: { chance: 0 },
  Fey: { chance: 80, dice: [1, 4], apl: true, setting: [1, 2, 3] },
  Fiend: { chance: 90, dice: [2, 8], apl: true, setting: [1, 2, 3] },
  Giant: { chance: 95, dice: [2, 4], apl: true, setting: [1, 2, 3] },
  Humanoid: { chance: 95, dice: [2, 6], apl: true, setting: [0.5, 1, 2] },
  Monstrosity: { chance: 10, dice: [1, 4], setting: [0, 1, 2] },
  Ooze: { chance: 80, dice: [2, 12], apl: true, setting: [1, 1, 2] },
  Plant: { chance: 40, dice: [2, 10], setting: [1, 1, 2] },
  Undead: { chance: 20, dice: [1, 4], apl: true, setting: [1, 1, 2] },
}

// Valores de gemas e arte representam apenas o preço total, não sua identificação.
const hoardRules = {
  Aberration: { gold: [2, 4, 50, true], gems: ['apl', 50], art: [[1, 4], 25], items: 'party' },
  Beast: { gold: 5, gems: ['half', 10], items: 1 },
  Celestial: { gold: [2, 4, 10, true], art: [1, 750], items: [1, 4] },
  Construct: { gold: [2, 4, 1, false], gems: [1, 50], items: 1 },
  Dragon: { gold: [4, 6, 100, true], gems: [[2, 10], 100], art: [[2, 6], 250], items: 'doubleParty', dragonGems: true },
  Elemental: { gold: 5, gems: ['half', 10], items: 1 },
  Fey: { gold: [2, 4, 100, true], gems: ['half', 50], art: ['apl', 100], items: [1, 8] },
  Fiend: { gold: [2, 6, 100, true], gems: ['apl', 100], art: [1, 2500], items: 'party' },
  Giant: { gold: [2, 4, 10, true], items: [1, 8], externalArt: 'O PDF sugere consultar itens da bolsa de um gigante em Storm King’s Thunder.' },
  Humanoid: { gold: [1, 6, 100, true], gems: [[1, 4], 500], items: [1, 8], externalArt: 'Objetos de arte: consulte as tabelas do DMG, exceto a de 7.500 gp, e adicione seus valores manualmente.' },
  Monstrosity: { gold: 5, gems: ['half', 10], items: 1 },
  Ooze: { gold: [2, 4, 1, false], gems: [1, 50], items: 1 },
  Plant: { gold: [2, 4, 1, false], gems: [1, 50], items: [1, 4] },
  Undead: { gold: [2, 4, 50, true], gems: ['half', 750], art: [[1, 4], 25], items: 'party' },
}

function quantity(spec, config, random) {
  if (Array.isArray(spec)) return rollDice(spec[0], spec[1], random)
  if (spec === 'apl') return config.apl
  if (spec === 'half') return Math.floor(config.apl / 2)
  if (spec === 'party') return config.party
  if (spec === 'doubleParty') return config.party * 2
  return spec
}

export function generateTreasure(config, random = Math.random) {
  const { creature, mode, apl, cr, party, setting } = config
  if (!individualRules[creature] || !['Individual', 'Acumulado'].includes(mode)
    || !Number.isInteger(apl) || apl < 1 || apl > 20
    || !Number.isInteger(party) || party < 1 || party > 20
    || !Number.isFinite(cr) || cr < 0 || cr > 30
    || !['Low Fantasy', 'Mid Fantasy', 'High Fantasy'].includes(setting)) {
    throw new Error('Configuração inválida: use APL e grupo inteiros de 1 a 20 e CR de 0 a 30.')
  }

  if (mode === 'Individual') {
    const rule = individualRules[creature]
    const chance = typeof rule.chance === 'function' ? rule.chance(cr) : rule.chance
    if (chance === 0 || rollDice(1, 100, random) > chance) {
      return { gold: 0, gems: 0, art: 0, itemCount: 0, notes: ['A criatura não possui tesouro individual nesta rolagem.'] }
    }
    const base = rule.fixed ?? rollDice(...rule.dice, random)
    const settingIndex = ['Low Fantasy', 'Mid Fantasy', 'High Fantasy'].indexOf(setting)
    return { gold: base * (rule.apl ? apl : 1) * rule.setting[settingIndex], gems: 0, art: 0, itemCount: 0, notes: [] }
  }

  const rule = hoardRules[creature]
  const gold = Array.isArray(rule.gold)
    ? rollDice(rule.gold[0], rule.gold[1], random) * rule.gold[2] * (rule.gold[3] ? apl : 1)
    : rule.gold
  const gems = rule.gems ? quantity(rule.gems[0], config, random) * rule.gems[1] : 0
  const art = rule.art ? quantity(rule.art[0], config, random) * rule.art[1] : 0
  const itemCount = quantity(rule.items, config, random)
  const notes = []
  if (gems || art) notes.push('Identifique as gemas e os objetos de arte consultando as tabelas externas do DMG.')
  if (rule.dragonGems) notes.push('As gemas devem corresponder à cor do dragão.')
  if (rule.externalArt) notes.push(rule.externalArt)
  return { gold, gems, art, itemCount, notes }
}
