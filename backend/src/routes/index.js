import { itemRoutes } from './itemRoutes.js'
import { presetRoutes } from './presetRoutes.js'
import { presetSourceRoutes } from './presetSourceRoutes.js'
import { publishedLootRoutes } from './publishedLootRoutes.js'
import { publishedLootItemRoutes } from './publishedLootItemRoutes.js'
import { sourceRoutes } from './sourceRoutes.js'
import { authRoutes } from './authRoutes.js'
import { dashboardRoutes } from './dashboardRoutes.js'

export const routes = [
  ...authRoutes,
  ...dashboardRoutes,
  ...sourceRoutes,
  ...itemRoutes,
  ...presetRoutes,
  ...presetSourceRoutes,
  ...publishedLootRoutes,
  ...publishedLootItemRoutes,
]
