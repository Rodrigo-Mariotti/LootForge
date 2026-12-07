import * as publishedLootController from '../controllers/publishedLootController.js'

export const publishedLootRoutes = [
  { method: 'GET', pattern: /^\/api\/published-loots$/, handler: publishedLootController.list },
  { method: 'POST', pattern: /^\/api\/published-loots$/, access: 'master', handler: publishedLootController.create },
  { method: 'GET', pattern: /^\/api\/published-loots\/([^/]+)$/, handler: publishedLootController.find },
  { method: 'PATCH', pattern: /^\/api\/published-loots\/([^/]+)$/, access: 'master', handler: publishedLootController.update },
  { method: 'DELETE', pattern: /^\/api\/published-loots\/([^/]+)$/, access: 'master', handler: publishedLootController.remove },
]
