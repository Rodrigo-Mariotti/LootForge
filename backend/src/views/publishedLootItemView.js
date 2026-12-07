function presentPublishedLootItem(item, { includeCatalogSnapshot = false } = {}) {
  return {
    id: item.id,
    lootId: item.lootId,
    catalogItemId: item.catalogItemId,
    position: item.position,
    quantity: item.quantity,
    nameSnapshot: item.nameSnapshot,
    categorySnapshot: item.categorySnapshot,
    raritySnapshot: item.raritySnapshot,
    ...(includeCatalogSnapshot
      ? { catalogDescriptionSnapshot: item.catalogDescriptionSnapshot }
      : {}),
    publishedDescription: item.publishedDescription,
  }
}

export function presentPublishedLootItemList({ total, items }, options) {
  return { total, items: items.map(item => presentPublishedLootItem(item, options)) }
}

export function presentPublishedLootItemDetail(item, options) {
  return presentPublishedLootItem(item, options)
}