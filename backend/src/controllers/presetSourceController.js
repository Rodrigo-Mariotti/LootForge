import * as presetSourceModel from '../models/presetSourceModel.js'
import { HttpError } from '../errors/httpError.js'
import {
  presentPresetSourceDetail,
  presentPresetSourceList,
} from '../views/presetSourceView.js'
import { sendJson } from '../views/jsonView.js'
import {
  assertAllowedFields,
  validatePagination,
  validateUuid,
} from '../utils/validation.js'

const fields = new Set(['presetId', 'sourceId'])

function readRelation(body) {
  assertAllowedFields(body, fields)
  return {
    presetId: validateUuid(body.presetId, 'presetId'),
    sourceId: validateUuid(body.sourceId, 'sourceId'),
  }
}

export async function list({ query }, response) {
  const pagination = validatePagination(query)
  const presetId = validateUuid(query.presetId, 'presetId', { optional: true })
  const sourceId = validateUuid(query.sourceId, 'sourceId', { optional: true })
  const result = await presetSourceModel.list({
    presetId,
    sourceId,
    ...pagination,
  })
  sendJson(response, 200, presentPresetSourceList(result))
}

export async function find({ params }, response) {
  const relation = await presetSourceModel.findByIds(
    validateUuid(params.presetId, 'presetId'),
    validateUuid(params.sourceId, 'sourceId'),
  )
  if (!relation) throw new HttpError(404, 'Fonte não associada a esse preset.')
  sendJson(response, 200, presentPresetSourceDetail(relation))
}

export async function add({ body }, response) {
  const { presetId, sourceId } = readRelation(body)
  const relation = await presetSourceModel.add(presetId, sourceId)
  sendJson(response, 201, presentPresetSourceDetail(relation), {
    Location: `/api/preset-sources/${presetId}/${sourceId}`,
  })
}

export async function remove({ params }, response) {
  const relation = await presetSourceModel.remove(
    validateUuid(params.presetId, 'presetId'),
    validateUuid(params.sourceId, 'sourceId'),
  )
  if (!relation) throw new HttpError(404, 'Fonte não associada a esse preset.')
  sendJson(response, 204)
}