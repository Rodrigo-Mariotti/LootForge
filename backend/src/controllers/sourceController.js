import * as sourceModel from '../models/sourceModel.js'
import { HttpError } from '../errors/httpError.js'
import { presentSource, presentSourceList } from '../views/sourceView.js'
import { sendJson } from '../views/jsonView.js'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function readId(value) {
  if (!uuidPattern.test(value)) {
    throw new HttpError(400, 'O identificador precisa ser um UUID válido.')
  }
  return value
}

function readName(body, partial = false) {
  const fields = Object.keys(body)
  if (fields.some(field => field !== 'name')) {
    throw new HttpError(400, 'O único campo aceito é name.')
  }
  if (partial && !fields.includes('name')) {
    throw new HttpError(400, 'Informe name para atualizar a fonte.')
  }

  const { name } = body
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    throw new HttpError(400, 'name precisa conter de 1 a 100 caracteres.')
  }

  return name.trim()
}

export async function list({ query }, response) {
  const limit = Number(query.limit ?? 50)
  const offset = Number(query.offset ?? 0)

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new HttpError(400, 'limit precisa ser um inteiro entre 1 e 100.')
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new HttpError(400, 'offset precisa ser um inteiro maior ou igual a zero.')
  }

  const result = await sourceModel.list({
    search: query.search?.trim(),
    limit,
    offset,
  })

  sendJson(response, 200, presentSourceList(result))
}

export async function find({ params }, response) {
  const source = await sourceModel.findById(readId(params.id))
  if (!source) throw new HttpError(404, 'Fonte não encontrada.')
  sendJson(response, 200, presentSource(source))
}

export async function create({ body }, response) {
  const source = await sourceModel.create(readName(body))
  sendJson(response, 201, presentSource(source), {
    Location: `/api/sources/${source.id}`,
  })
}

export async function update({ params, body }, response) {
  const source = await sourceModel.update(readId(params.id), readName(body, true))
  if (!source) throw new HttpError(404, 'Fonte não encontrada.')
  sendJson(response, 200, presentSource(source))
}

export async function remove({ params }, response) {
  try {
    const source = await sourceModel.remove(readId(params.id))
    if (!source) throw new HttpError(404, 'Fonte não encontrada.')
    sendJson(response, 204)
  } catch (error) {
    if (error?.code === '23503') {
      throw new HttpError(409, 'A fonte está associada a itens e não pode ser removida.')
    }
    throw error
  }
}