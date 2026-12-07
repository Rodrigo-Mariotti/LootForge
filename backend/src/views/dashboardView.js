export function presentDashboard(summary) {
  return {
    counts: {
      sources: summary.sources,
      items: summary.items,
      presets: summary.presets,
      publishedLoots: summary.published_loots,
      publishedLootItems: summary.published_loot_items,
    },
    totalValueGp: Number(summary.total_value_gp),
    recentLoots: summary.recentLoots.map((loot) => ({
      id: loot.id,
      name: loot.name,
      publishedAt: loot.publishedAt,
      goldGp: Number(loot.goldGp),
      gemsGp: Number(loot.gemsGp),
      artGp: Number(loot.artGp),
      itemCount: loot.itemCount,
    })),
  };
}
