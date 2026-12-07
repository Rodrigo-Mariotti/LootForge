import { HttpError } from '../errors/httpError.js'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function assertAllowedFields(body, allowedFields) {
  const unexpected = Object.keys(body).filter(field => !allowedFields.has(field))
  if (unexpected.length) {
    throw new HttpError(400, `Campos não aceitos: ${unexpected.join(', ')}.`)
  }
}

export function validateUuid(value, field = 'id', { optional = false, nullable = false } = {}) {
  if (value === undefined && optional) return undefined
  if (value === null && nullable) return null
  if (typeof value !== 'string' || !uuidPattern.test(value)) {
    throw new HttpError(400, `${field} precisa ser um UUID válido.`)
  }
  return value
}

export function validateText(value, field, maxLength, {
  optional = false,
  nullable = false,
  allowEmpty = false,
} = {}) {
  if (value === undefined && optional) return undefined
  if (value === null && nullable) return null
  if (typeof value !== 'string' || value.length > maxLength) {
    throw new HttpError(400, `${field} precisa ser um texto de até ${maxLength} caracteres.`)
  }
  const normalized = value.trim()
  if (!allowEmpty && !normalized) {
    throw new HttpError(400, `${field} não pode ficar vazio.`)
  }
  return normalized
}

export function validateNumber(value, field, {
  optional = false,
  nullable = false,
  minimum = 0,
  maximum = Number.POSITIVE_INFINITY,
  integer = false,
} = {}) {
  if (value === undefined && optional) return undefined
  if (value === null && nullable) return null
  if (
    typeof value !== 'number'
    || !Number.isFinite(value)
    || value < minimum
    || value > maximum
    || (integer && !Number.isInteger(value))
  ) {
    const type = integer ? 'inteiro' : 'número'
    const range = Number.isFinite(maximum)
      ? `entre ${minimum} e ${maximum}`
      : `maior ou igual a ${minimum}`
    throw new HttpError(400, `${field} precisa ser um ${type} ${range}.`)
  }
  return value
}

export function validateObject(value, field, { optional = false } = {}) {
  if (value === undefined && optional) return undefined
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new HttpError(400, `${field} precisa ser um objeto JSON.`)
  }
  return value
}

export function validateEnum(value, field, values, { optional = false } = {}) {
  if (value === undefined && optional) return undefined
  if (!values.includes(value)) {
    throw new HttpError(400, `${field} contém um valor inválido.`)
  }
  return value
}

export function validatePagination(query) {
  const limit = Number(query.limit ?? 50)
  const offset = Number(query.offset ?? 0)
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new HttpError(400, 'limit precisa ser um inteiro entre 1 e 100.')
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new HttpError(400, 'offset precisa ser um inteiro maior ou igual a zero.')
  }
  return { limit, offset }
}
