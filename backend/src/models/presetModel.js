import { db } from '../config/pgpConnection.js'

const columns = `
  id,
  name,
  description,
  color,
  config,
  created_at AS "createdAt",
  updated_at AS "updatedAt"`

export async function list({ search, limit, offset }) {
  const where = search ? 'WHERE name ILIKE ${search}' : ''
  const params = {
    ...(search ? { search: `%${search}%` } : {}),
    limit,
    offset,
  }
  const [presets, count] = await Promise.all([
    db.any(
      `SELECT ${columns} FROM presets ${where}
       ORDER BY name ASC, id
       LIMIT \${limit} OFFSET \${offset}`,
      params,
    ),
    db.one(`SELECT COUNT(*)::int AS total FROM presets ${where}`, params),
  ])
  return { total: count.total, presets }
}

export function findById(id) {
  return db.oneOrNone(`SELECT ${columns} FROM presets WHERE id = $1`, [id])
}

export function create(preset) {
  return db.one(
    `INSERT INTO presets (name, description, color, config)
     VALUES ($[name], $[description], $[color], $[config])
     RETURNING ${columns}`,
    preset,
  )
}

export async function update(id, changes) {
  const fields = {
    name: 'name',
    description: 'description',
    color: 'color',
    config: 'config',
  }
  const entries = Object.entries(changes).filter(([field]) => fields[field])
  if (!entries.length) return findById(id)
  const assignments = entries.map(([field], index) => `${fields[field]} = $${index + 2}`)
  const values = entries.map(([, value]) => value)
  const updated = await db.oneOrNone(
    `UPDATE presets SET ${assignments.join(', ')}
     WHERE id = $1 RETURNING id`,
    [id, ...values],
  )
  return updated ? findById(updated.id) : null
}

export function remove(id) {
  return db.oneOrNone('DELETE FROM presets WHERE id = $1 RETURNING id', [id])
}