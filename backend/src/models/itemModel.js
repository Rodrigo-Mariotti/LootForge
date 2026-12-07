import { db } from '../config/pgpConnection.js'

const selectedColumns = `
  i.id,
  i.name,
  i.category,
  i.subtype,
  i.rarity,
  i.source_id AS "sourceId",
  s.name AS source,
  i.requires_attunement AS "requiresAttunement",
  i.attunement_requirement AS "attunementRequirement",
  i.bonus,
  i.charges,
  i.recharge,
  i.original_type_line AS "typeLine",
  i.description,
  i.page_dmg AS "pageDmg",
  i.weight,
  i.value_gp AS "valueGp",
  i.created_at AS "createdAt",
  i.updated_at AS "updatedAt"`

const mutableColumns = {
  name: 'name',
  category: 'category',
  subtype: 'subtype',
  rarity: 'rarity',
  sourceId: 'source_id',
  requiresAttunement: 'requires_attunement',
  attunementRequirement: 'attunement_requirement',
  bonus: 'bonus',
  charges: 'charges',
  recharge: 'recharge',
  typeLine: 'original_type_line',
  description: 'description',
  pageDmg: 'page_dmg',
  weight: 'weight',
  valueGp: 'value_gp',
}

const fromItems = 'FROM items i JOIN sources s ON s.id = i.source_id'

export async function list({ search, category, rarity, sourceId, sort, order, limit, offset }) {
  const conditions = []
  const params = { limit, offset }

  if (search) {
    conditions.push('(i.name ILIKE ${search} OR i.description ILIKE ${search})')
    params.search = `%${search}%`
  }
  if (category) {
    conditions.push('i.category = ${category}')
    params.category = category
  }
  if (rarity) {
    conditions.push('i.rarity = ${rarity}')
    params.rarity = rarity
  }
  if (sourceId) {
    conditions.push('i.source_id = ${sourceId}')
    params.sourceId = sourceId
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const orderColumns = { name: 'i.name', rarity: 'i.rarity', value: 'i.value_gp' }
  const orderBy = orderColumns[sort] ?? orderColumns.name
  const direction = order === 'desc' ? 'DESC' : 'ASC'

  const [items, count] = await Promise.all([
    db.any(
      `SELECT ${selectedColumns} ${fromItems} ${where}
       ORDER BY ${orderBy} ${direction}, i.id
       LIMIT \${limit} OFFSET \${offset}`,
      params,
    ),
    db.one(`SELECT COUNT(*)::int AS total FROM items i ${where}`, params),
  ])

  return { total: count.total, items }
}

export function findById(id) {
  return db.oneOrNone(
    `SELECT ${selectedColumns} ${fromItems} WHERE i.id = $1`,
    [id],
  )
}

export async function create(item) {
  return db.tx(async transaction => {
    const inserted = await transaction.one(
      `INSERT INTO items (
         name, category, subtype, rarity, source_id, requires_attunement,
         attunement_requirement, bonus, charges, recharge, original_type_line,
         description, page_dmg, weight, value_gp
       ) VALUES (
         $[name], $[category], $[subtype], $[rarity], $[sourceId],
         $[requiresAttunement], $[attunementRequirement], $[bonus], $[charges],
         $[recharge], $[typeLine], $[description], $[pageDmg], $[weight], $[valueGp]
       )
       RETURNING id`,
      item,
    )

    return transaction.one(
      `SELECT ${selectedColumns} ${fromItems} WHERE i.id = $1`,
      [inserted.id],
    )
  })
}

export async function update(id, changes) {
  const entries = Object.entries(changes).filter(([key]) => mutableColumns[key])
  if (!entries.length) return findById(id)

  const assignments = entries.map(
    ([key], index) => `${mutableColumns[key]} = $${index + 2}`,
  )
  const values = entries.map(([, value]) => value)
  const updated = await db.oneOrNone(
    `UPDATE items SET ${assignments.join(', ')}
     WHERE id = $1 RETURNING id`,
    [id, ...values],
  )

  return updated ? findById(updated.id) : null
}

export async function remove(id) {
  return db.oneOrNone('DELETE FROM items WHERE id = $1 RETURNING id', [id])
}
