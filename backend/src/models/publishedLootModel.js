import { db } from "../config/pgpConnection.js";

const lootColumns = `
  loot.id,
  loot.name,
  loot.preset_id AS "presetId",
  loot.config_snapshot AS "configSnapshot",
  loot.gold_gp AS "goldGp",
  loot.gems_gp AS "gemsGp",
  loot.art_gp AS "artGp",
  loot.published_at AS "publishedAt",
  loot.updated_at AS "updatedAt",
  loot.published_by AS "publishedBy",
  COALESCE((
    SELECT jsonb_agg(
      jsonb_build_object(
        'id', item.id,
        'lootId', item.loot_id,
        'catalogItemId', item.catalog_item_id,
        'position', item.position,
        'quantity', item.quantity,
        'nameSnapshot', item.name_snapshot,
        'categorySnapshot', item.category_snapshot,
        'raritySnapshot', item.rarity_snapshot,
        'catalogDescriptionSnapshot', item.catalog_description_snapshot,
        'publishedDescription', item.published_description
      ) ORDER BY item.position, item.id
    )
    FROM published_loot_items item
    WHERE item.loot_id = loot.id
  ), '[]'::jsonb) AS items`;

const lootFields = {
  name: "name",
  presetId: "preset_id",
  configSnapshot: "config_snapshot",
  goldGp: "gold_gp",
  gemsGp: "gems_gp",
  artGp: "art_gp",
  publishedBy: "published_by",
};

function findByIdIn(database, id) {
  return database.oneOrNone(
    `SELECT ${lootColumns}
     FROM published_loots loot
     WHERE loot.id = $1`,
    [id],
  );
}

async function insertItems(transaction, lootId, items) {
  for (const item of items) {
    await transaction.none(
      `INSERT INTO published_loot_items (
         loot_id,
         catalog_item_id,
         position,
         quantity,
         name_snapshot,
         category_snapshot,
         rarity_snapshot,
         catalog_description_snapshot,
         published_description
       ) VALUES (
         $[lootId],
         $[catalogItemId],
         $[position],
         $[quantity],
         $[nameSnapshot],
         $[categorySnapshot],
         $[raritySnapshot],
         $[catalogDescriptionSnapshot],
         $[publishedDescription]
       )`,
      { lootId, ...item },
    );
  }
}

export async function list({ search, limit, offset }) {
  const where = search ? "WHERE loot.name ILIKE ${search}" : "";
  const params = {
    ...(search ? { search: `%${search}%` } : {}),
    limit,
    offset,
  };
  const [publishedLoots, count] = await Promise.all([
    db.any(
      `SELECT ${lootColumns}
       FROM published_loots loot
       ${where}
       ORDER BY loot.published_at DESC, loot.id
       LIMIT \${limit} OFFSET \${offset}`,
      params,
    ),
    db.one(
      `SELECT COUNT(*)::int AS total
       FROM published_loots loot
       ${where}`,
      params,
    ),
  ]);
  return { total: count.total, publishedLoots };
}

export function findById(id) {
  return findByIdIn(db, id);
}

export async function create(loot) {
  return db.tx(async (transaction) => {
    const inserted = await transaction.one(
      `INSERT INTO published_loots (
         name,
         preset_id,
         config_snapshot,
         gold_gp,
         gems_gp,
         art_gp,
         published_by
       ) VALUES (
         $[name],
         $[presetId],
         $[configSnapshot],
         $[goldGp],
         $[gemsGp],
         $[artGp],
         $[publishedBy]
       )
       RETURNING id`,
      loot,
    );

    await insertItems(transaction, inserted.id, loot.items);
    return findByIdIn(transaction, inserted.id);
  });
}

export async function update(id, changes) {
  return db.tx(async (transaction) => {
    const existing = await transaction.oneOrNone("SELECT id FROM published_loots WHERE id = $1", [
      id,
    ]);
    if (!existing) return null;

    const entries = Object.entries(changes).filter(([field]) => lootFields[field]);
    if (entries.length) {
      const assignments = entries.map(([field], index) => `${lootFields[field]} = $${index + 2}`);
      const values = entries.map(([, value]) => value);
      await transaction.none(
        `UPDATE published_loots
         SET ${assignments.join(", ")}
         WHERE id = $1`,
        [id, ...values],
      );
    }

    if (changes.items !== undefined) {
      await transaction.none("DELETE FROM published_loot_items WHERE loot_id = $1", [id]);
      await insertItems(transaction, id, changes.items);
    }

    return findByIdIn(transaction, id);
  });
}

export function remove(id) {
  return db.oneOrNone("DELETE FROM published_loots WHERE id = $1 RETURNING id", [id]);
}
