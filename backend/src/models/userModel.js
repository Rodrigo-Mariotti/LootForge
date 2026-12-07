import { db } from '../config/pgpConnection.js'

export function findByEmail(email) {
  return db.oneOrNone(
    `SELECT id, email, display_name, password_hash, role
     FROM users
     WHERE LOWER(email) = $1`,
    [email],
  )
}

export function findById(id) {
  return db.oneOrNone(
    `SELECT id, email, display_name, role
     FROM users
     WHERE id = $1`,
    [id],
  )
}

export function create({ email, displayName, passwordHash, role = 'player' }) {
  return db.one(
    `INSERT INTO users (email, display_name, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email, display_name, role`,
    [email, displayName, passwordHash, role],
  )
}