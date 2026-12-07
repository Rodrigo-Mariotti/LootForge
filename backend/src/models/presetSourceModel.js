import { db } from '../config/pgpConnection.js'

const columns = `
  preset_id AS "presetId",
  preset.name AS "presetName",
  source_id AS "sourceId",
  source.name AS "sourceName"`

const joins = `
  FROM preset_sources relation
  JOIN presets preset ON preset.id = relation.preset_id
  JOIN sources source ON source.id = relation.source_id`

export async function list({ presetId, sourceId, limit, offset }) {
  const conditions = []
  const params = { limit, offset }
  if (presetId) {
    conditions.push('relation.preset_id = ${presetId}')
    params.presetId = presetId
  }
  if (sourceId) {
    conditions.push('relation.source_id = ${sourceId}')
    params.sourceId = sourceId
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const [relations, count] = await Promise.all([
    db.any(
      `SELECT ${columns} ${joins} ${where}
       ORDER BY preset.name, source.name
       LIMIT \${limit} OFFSET \${offset}`,
      params,
    ),
    db.one(
      `SELECT COUNT(*)::int AS total FROM preset_sources relation ${where}`,
      params,
    ),
  ])
  return { total: count.total, presetSources: relations }
}

export function findByIds(presetId, sourceId) {
  return db.oneOrNone(
    `SELECT ${columns} ${joins}
     WHERE relation.preset_id = $1 AND relation.source_id = $2`,
    [presetId, sourceId],
  )
}

export async function add(presetId, sourceId) {
  await db.none(
    'INSERT INTO preset_sources (preset_id, source_id) VALUES ($1, $2)',
    [presetId, sourceId],
  )
  return findByIds(presetId, sourceId)
}

export function remove(presetId, sourceId) {
  return db.oneOrNone(
    `DELETE FROM preset_sources
     WHERE preset_id = $1 AND source_id = $2
     RETURNING preset_id AS "presetId", source_id AS "sourceId"`,
    [presetId, sourceId],
  )
}