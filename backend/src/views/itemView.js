function numberOrNull(value) {
  return value == null ? null : Number(value)
}

function presentItem(item) {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    subtype: item.subtype,
    rarity: item.rarity,
    sourceId: item.sourceId,
    source: item.source,
    requiresAttunement: item.requiresAttunement,
    attunementRequirement: item.attunementRequirement,
    bonus: item.bonus,
    charges: item.charges,
    recharge: item.recharge,
    typeLine: item.typeLine,
    description: item.description,
    pageDmg: item.pageDmg,
    weight: numberOrNull(item.weight),
    valueGp: numberOrNull(item.valueGp),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }
}

export function presentItemList({ total, items }) {
  return { total, items: items.map(presentItem) }
}

export function presentItemDetail(item) {
  return presentItem(item)
}