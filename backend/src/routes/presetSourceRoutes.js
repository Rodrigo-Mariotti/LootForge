import * as presetSourceController from '../controllers/presetSourceController.js'

export const presetSourceRoutes = [
  { method: 'GET', pattern: /^\/api\/preset-sources$/, handler: presetSourceController.list },
  { method: 'POST', pattern: /^\/api\/preset-sources$/, access: 'master', handler: presetSourceController.add },
  {
    method: 'GET',
    pattern: /^\/api\/preset-sources\/(?<presetId>[^/]+)\/(?<sourceId>[^/]+)$/,
    handler: presetSourceController.find,
  },
  {
    method: 'DELETE',
    pattern: /^\/api\/preset-sources\/(?<presetId>[^/]+)\/(?<sourceId>[^/]+)$/,
    access: 'master',
    handler: presetSourceController.remove,
  },
]
