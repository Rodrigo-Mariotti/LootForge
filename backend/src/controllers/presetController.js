import * as presetModel from '../models/presetModel.js'
import { HttpError } from '../errors/httpError.js'
import { presentPresetDetail, presentPresetList } from '../views/presetView.js'
import { sendJson } from '../views/jsonView.js'
import {
  assertAllowedFields,
  validateObject,
  validatePagination,
  validateText,
  validateUuid,
} from '../utils/validation.js'

const colors = ['Dourado', 'Azul', 'Verde', 'Violeta', 'Rosa', 'Vermelho']
const fields = new Set(['name', 'description', 'color', 'config'])

function validatePreset(body, partial = false) {
  assertAllowedFields(body, fields)
  const preset = {}

  if (body.name !== undefined || !partial) {
    preset.name = validateText(body.name, 'name', 100)
  }
  if (body.description !== undefined || !partial) {
    preset.description = validateText(body.description ?? null, 'description', 10000, {
      optional: partial,
      nullable: !partial,
      allowEmpty: true,
    }) ?? null
  }
  if (body.color !== undefined || !partial) {
    const color = body.color ?? 'Dourado'
    if (!colors.includes(color)) throw new HttpError(400, 'color contém um valor inválido.')
    preset.color = color
  }
  if (body.config !== undefined || !partial) {
    preset.config = validateObject(body.config, 'config')
  }
  if (partial && !Object.keys(preset).length) {
    throw new HttpError(400, 'Informe ao menos um campo para atualizar.')
  }
  return preset
}

export async function list({ query }, response) {
  const pagination = validatePagination(query)
  const result = await presetModel.list({
    search: query.search?.trim(),
    ...pagination,
  })
  sendJson(response, 200, presentPresetList(result))
}

export async function find({ params }, response) {
  const preset = await presetModel.findById(validateUuid(params.id))
  if (!preset) throw new HttpError(404, 'Preset não encontrado.')
  sendJson(response, 200, presentPresetDetail(preset))
}

export async function create({ body }, response) {
  const preset = await presetModel.create(validatePreset(body))
  sendJson(response, 201, presentPresetDetail(preset), {
    Location: `/api/presets/${preset.id}`,
  })
}

export async function update({ params, body }, response) {
  const preset = await presetModel.update(
    validateUuid(params.id),
    validatePreset(body, true),
  )
  if (!preset) throw new HttpError(404, 'Preset não encontrado.')
  sendJson(response, 200, presentPresetDetail(preset))
}

export async function remove({ params }, response) {
  const preset = await presetModel.remove(validateUuid(params.id))
  if (!preset) throw new HttpError(404, 'Preset não encontrado.')
  sendJson(response, 204)
}