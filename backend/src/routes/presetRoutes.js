import * as presetController from '../controllers/presetController.js'

export const presetRoutes = [
  { method: 'GET', pattern: /^\/api\/presets$/, handler: presetController.list },
  { method: 'POST', pattern: /^\/api\/presets$/, access: 'master', handler: presetController.create },
  { method: 'GET', pattern: /^\/api\/presets\/([^/]+)$/, handler: presetController.find },
  { method: 'PATCH', pattern: /^\/api\/presets\/([^/]+)$/, access: 'master', handler: presetController.update },
  { method: 'DELETE', pattern: /^\/api\/presets\/([^/]+)$/, access: 'master', handler: presetController.remove },
]
