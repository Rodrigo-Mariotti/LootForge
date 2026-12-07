import * as sourceController from '../controllers/sourceController.js'

export const sourceRoutes = [
  { method: 'GET', pattern: /^\/api\/sources$/, handler: sourceController.list },
  { method: 'POST', pattern: /^\/api\/sources$/, access: 'master', handler: sourceController.create },
  { method: 'GET', pattern: /^\/api\/sources\/([^/]+)$/, handler: sourceController.find },
  { method: 'PATCH', pattern: /^\/api\/sources\/([^/]+)$/, access: 'master', handler: sourceController.update },
  { method: 'DELETE', pattern: /^\/api\/sources\/([^/]+)$/, access: 'master', handler: sourceController.remove },
]
