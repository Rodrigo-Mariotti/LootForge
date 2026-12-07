import * as publishedLootItemController from '../controllers/publishedLootItemController.js'

export const publishedLootItemRoutes = [
  { method: 'GET', pattern: /^\/api\/published-loot-items$/, handler: publishedLootItemController.list },
  { method: 'POST', pattern: /^\/api\/published-loot-items$/, access: 'master', handler: publishedLootItemController.create },
  { method: 'GET', pattern: /^\/api\/published-loot-items\/([^/]+)$/, handler: publishedLootItemController.find },
  { method: 'PATCH', pattern: /^\/api\/published-loot-items\/([^/]+)$/, access: 'master', handler: publishedLootItemController.update },
  { method: 'DELETE', pattern: /^\/api\/published-loot-items\/([^/]+)$/, access: 'master', handler: publishedLootItemController.remove },
]
