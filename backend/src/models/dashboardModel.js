import { db } from "../config/pgpConnection.js";

export async function getSummary() {
  const [counts, recentLoots] = await Promise.all([
    db.one(`
      SELECT
        (SELECT COUNT(*)::int FROM sources) AS sources,
        (SELECT COUNT(*)::int FROM items) AS items,
        (SELECT COUNT(*)::int FROM presets) AS presets,
        (SELECT COUNT(*)::int FROM published_loots) AS published_loots,
        (SELECT COUNT(*)::int FROM published_loot_items) AS published_loot_items,
        (SELECT COALESCE(SUM(gold_gp + gems_gp + art_gp), 0)
         FROM published_loots) AS total_value_gp
    `),
    db.any(`
      SELECT
        loot.id,
        loot.name,
        loot.published_at AS "publishedAt",
        loot.gold_gp AS "goldGp",
        loot.gems_gp AS "gemsGp",
        loot.art_gp AS "artGp",
        COUNT(item.id)::int AS "itemCount"
      FROM published_loots loot
      LEFT JOIN published_loot_items item ON item.loot_id = loot.id
      GROUP BY loot.id
      ORDER BY loot.published_at DESC, loot.id
      LIMIT 5
    `),
  ]);

  return { ...counts, recentLoots };
}
