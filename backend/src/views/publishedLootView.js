function presentPublishedLoot(loot, { includeCatalogSnapshot = false } = {}) {
  return {
    id: loot.id,
    name: loot.name,
    presetId: loot.presetId,
    configSnapshot: loot.configSnapshot,
    goldGp: loot.goldGp == null ? null : Number(loot.goldGp),
    gemsGp: loot.gemsGp == null ? null : Number(loot.gemsGp),
    artGp: loot.artGp == null ? null : Number(loot.artGp),
    publishedAt: loot.publishedAt,
    updatedAt: loot.updatedAt,
    publishedBy: loot.publishedBy,
    items: (loot.items ?? []).map(item => {
      if (includeCatalogSnapshot) return item
      const { catalogDescriptionSnapshot, ...publicItem } = item
      return publicItem
    }),
  }
}

export function presentPublishedLootList({ total, publishedLoots }, options) {
  return {
    total,
    publishedLoots: publishedLoots.map(loot => presentPublishedLoot(loot, options)),
  }
}

export function presentPublishedLootDetail(loot, options) {
  return presentPublishedLoot(loot, options)
}