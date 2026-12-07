import * as itemController from '../controllers/itemController.js'

export const itemRoutes = [
  { method: 'GET', pattern: /^\/api\/items$/, handler: itemController.list },
  { method: 'POST', pattern: /^\/api\/items$/, access: 'master', handler: itemController.create },
  { method: 'GET', pattern: /^\/api\/items\/([^/]+)$/, handler: itemController.find },
  { method: 'PATCH', pattern: /^\/api\/items\/([^/]+)$/, access: 'master', handler: itemController.update },
  { method: 'DELETE', pattern: /^\/api\/items\/([^/]+)$/, access: 'master', handler: itemController.remove },
]
