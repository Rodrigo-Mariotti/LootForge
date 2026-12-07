import { db } from "../config/pgpConnection.js";

const columns = `
  id,
  loot_id AS "lootId",
  catalog_item_id AS "catalogItemId",
  position,
  quantity,
  name_snapshot AS "nameSnapshot",
  category_snapshot AS "categorySnapshot",
  rarity_snapshot AS "raritySnapshot",
  catalog_description_snapshot AS "catalogDescriptionSnapshot",
  published_description AS "publishedDescription"`;

const mutableColumns = {
  lootId: "loot_id",
  catalogItemId: "catalog_item_id",
  position: "position",
  quantity: "quantity",
  nameSnapshot: "name_snapshot",
  categorySnapshot: "category_snapshot",
  raritySnapshot: "rarity_snapshot",
  catalogDescriptionSnapshot: "catalog_description_snapshot",
  publishedDescription: "published_description",
};

export async function list({ lootId, limit, offset }) {
  const where = lootId ? "WHERE loot_id = ${lootId}" : "";
  const params = { ...(lootId ? { lootId } : {}), limit, offset };
  const [items, count] = await Promise.all([
    db.any(
      `SELECT ${columns}
       FROM published_loot_items
       ${where}
       ORDER BY position ASC, id
       LIMIT \${limit} OFFSET \${offset}`,
      params,
    ),
    db.one(
      `SELECT COUNT(*)::int AS total
       FROM published_loot_items
       ${where}`,
      params,
    ),
  ]);
  return { total: count.total, items };
}

export function findById(id) {
  return db.oneOrNone(`SELECT ${columns} FROM published_loot_items WHERE id = $1`, [id]);
}

export function create(item) {
  return db.one(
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
     )
     RETURNING ${columns}`,
    item,
  );
}

export async function update(id, changes) {
  const entries = Object.entries(changes).filter(([field]) => mutableColumns[field]);
  if (!entries.length) return findById(id);

  const assignments = entries.map(([field], index) => `${mutableColumns[field]} = $${index + 2}`);
  const values = entries.map(([, value]) => value);
  return db.oneOrNone(
    `UPDATE published_loot_items
     SET ${assignments.join(", ")}
     WHERE id = $1
     RETURNING ${columns}`,
    [id, ...values],
  );
}

export function remove(id) {
  return db.oneOrNone("DELETE FROM published_loot_items WHERE id = $1 RETURNING id", [id]);
}
