import * as itemModel from '../models/itemModel.js'
import { HttpError } from '../errors/httpError.js'
import { sendJson } from '../views/jsonView.js'
import { presentItemDetail, presentItemList } from '../views/itemView.js'

const categories = new Set([
  'Anel', 'Arma', 'Armadura', 'Cajado', 'Cetro', 'Equipamento',
  'Item Maravilhoso', 'Pergaminho', 'Poção', 'Varinha',
])
const rarities = new Set([
  'Mundano', 'Comum', 'Incomum', 'Raro', 'Muito Raro', 'Lendário', 'Artefato',
])
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const allowedFields = new Set([
  'name', 'category', 'subtype', 'rarity', 'sourceId', 'requiresAttunement',
  'attunementRequirement', 'bonus', 'charges', 'recharge', 'typeLine',
  'description', 'pageDmg', 'weight', 'valueGp',
])
const optionalTextFields = [
  ['subtype', 60],
  ['attunementRequirement', 10000],
  ['bonus', 50],
  ['charges', 1000],
  ['recharge', 1000],
  ['typeLine', 1000],
]

function validateText(value, field, maxLength, required = false) {
  if (value === undefined && !required) return undefined
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new HttpError(400, `${field} precisa ser um texto válido de até ${maxLength} caracteres.`)
  }
  return value.trim()
}

function validateNumber(value, field, minimum, maximum, integer = false) {
  if (value === undefined) return undefined
  if (value === null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum || value > maximum || (integer && !Number.isInteger(value))) {
    throw new HttpError(400, `${field} precisa ser um número válido entre ${minimum} e ${maximum}.`)
  }
  return value
}

function validateItem(body, partial = false) {
  const unknownFields = Object.keys(body).filter(key => !allowedFields.has(key))
  if (unknownFields.length) {
    throw new HttpError(400, `Campos não aceitos: ${unknownFields.join(', ')}.`)
  }

  const item = {}
  if (body.name !== undefined || !partial) {
    item.name = validateText(body.name, 'name', 150, !partial)
  }

  if (body.category !== undefined || !partial) {
    if (!categories.has(body.category)) throw new HttpError(400, 'category não é uma categoria válida.')
    item.category = body.category
  }

  if (body.rarity !== undefined || !partial) {
    if (!rarities.has(body.rarity)) throw new HttpError(400, 'rarity não é uma raridade válida.')
    item.rarity = body.rarity
  }

  if (body.sourceId !== undefined || !partial) {
    if (typeof body.sourceId !== 'string' || !uuidPattern.test(body.sourceId)) {
      throw new HttpError(400, 'sourceId precisa ser um UUID válido de uma fonte existente.')
    }
    item.sourceId = body.sourceId
  }

  if (body.description !== undefined || !partial) {
    item.description = validateText(body.description, 'description', 100000, !partial)
  }

  for (const [field, maxLength] of optionalTextFields) {
    if (body[field] !== undefined) {
      item[field] = body[field] === null ? null : validateText(body[field], field, maxLength)
    } else if (!partial) {
      item[field] = null
    }
  }

  if (body.requiresAttunement !== undefined || !partial) {
    if (body.requiresAttunement !== undefined && typeof body.requiresAttunement !== 'boolean') {
      throw new HttpError(400, 'requiresAttunement precisa ser booleano.')
    }
    item.requiresAttunement = body.requiresAttunement ?? false
  }

  for (const [field, minimum, maximum, integer] of [
    ['pageDmg', 1, 2147483647, true],
    ['weight', 0, 9999999.999, false],
    ['valueGp', 0, 99999999.9999, false],
  ]) {
    if (body[field] !== undefined) {
      item[field] = validateNumber(body[field], field, minimum, maximum, integer)
    } else if (!partial) {
      item[field] = null
    }
  }

  if (partial && !Object.keys(item).length) {
    throw new HttpError(400, 'Informe ao menos um campo válido para atualizar.')
  }

  return item
}

function readId(value) {
  if (!uuidPattern.test(value)) throw new HttpError(400, 'O identificador precisa ser um UUID válido.')
  return value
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

  const result = await itemModel.list({
    search: query.search?.trim(),
    category: query.category,
    rarity: query.rarity,
    sourceId: query.sourceId ? readId(query.sourceId) : undefined,
    sort: query.sort,
    order: query.order,
    limit,
    offset,
  })
  sendJson(response, 200, presentItemList(result))
}

export async function find({ params }, response) {
  const item = await itemModel.findById(readId(params.id))
  if (!item) throw new HttpError(404, 'Item não encontrado.')
  sendJson(response, 200, presentItemDetail(item))
}

export async function create({ body }, response) {
  const item = await itemModel.create(validateItem(body))
  sendJson(response, 201, presentItemDetail(item), { Location: `/api/items/${item.id}` })
}

export async function update({ params, body }, response) {
  const item = await itemModel.update(readId(params.id), validateItem(body, true))
  if (!item) throw new HttpError(404, 'Item não encontrado.')
  sendJson(response, 200, presentItemDetail(item))
}

export async function remove({ params }, response) {
  const result = await itemModel.remove(readId(params.id))
  if (!result) throw new HttpError(404, 'Item não encontrado.')
  sendJson(response, 204)
}
