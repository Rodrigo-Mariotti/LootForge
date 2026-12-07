import pgPromise from 'pg-promise'

const pgp = pgPromise()
const port = Number(process.env.DB_PORT ?? 5432)
const schema = process.env.DB_SCHEMA

if (!process.env.DB_NAME || !process.env.DB_USER) {
  throw new Error('Configure DB_NAME e DB_USER no arquivo backend/.env.')
}

if (schema && !/^[a-z_][a-z0-9_]*$/.test(schema)) {
  throw new Error('DB_SCHEMA precisa ser um identificador PostgreSQL válido em minúsculas.')
}

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('DB_PORT precisa ser um número entre 1 e 65535.')
}

export const db = pgp({
  host: process.env.DB_HOST ?? '127.0.0.1',
  port,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD ?? '',
  ...(schema ? { options: `-c search_path=${schema}` } : {}),
  max: 10,
})

export function closeDatabase() {
  return pgp.end()
}
