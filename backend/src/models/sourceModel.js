import { db } from '../config/pgpConnection.js'

export async function list({ search, limit, offset }) {
  const where = search ? 'WHERE name ILIKE ${search}' : ''
  const params = {
    ...(search ? { search: `%${search}%` } : {}),
    limit,
    offset,
  }

  const [sources, count] = await Promise.all([
    db.any(
      `SELECT id, name
       FROM sources
       ${where}
       ORDER BY name ASC
       LIMIT \${limit} OFFSET \${offset}`,
      params,
    ),
    db.one(
      `SELECT COUNT(*)::int AS total FROM sources ${where}`,
      params,
    ),
  ])

  return { total: count.total, sources }
}

export function findById(id) {
  return db.oneOrNone(
    'SELECT id, name FROM sources WHERE id = $1',
    [id],
  )
}

export function create(name) {
  return db.one(
    'INSERT INTO sources (name) VALUES ($1) RETURNING id, name',
    [name],
  )
}

export function update(id, name) {
  return db.oneOrNone(
    'UPDATE sources SET name = $2 WHERE id = $1 RETURNING id, name',
    [id, name],
  )
}

export function remove(id) {
  return db.oneOrNone(
    'DELETE FROM sources WHERE id = $1 RETURNING id',
    [id],
  )
}