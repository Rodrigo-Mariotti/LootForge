import { createServer } from 'node:http'
import { routes } from './routes/index.js'
import { readJsonBody } from './middlewares/readJsonBody.js'
import { handleError } from './middlewares/errorHandler.js'
import { HttpError } from './errors/httpError.js'
import { authorizeRequest } from './middlewares/authorizeRequest.js'

export function createApp() {
  return createServer(async (request, response) => {
    const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'
    const origin = request.headers.origin

    if (origin === frontendOrigin) {
      response.setHeader('Access-Control-Allow-Origin', frontendOrigin)
      response.setHeader('Vary', 'Origin')
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      response.setHeader('Access-Control-Allow-Credentials', 'true')
    }

    if (request.method === 'OPTIONS') {
      response.writeHead(origin === frontendOrigin ? 204 : 403)
      response.end()
      return
    }

    try {
      const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`)
      const pathMatches = routes
        .map(route => ({ route, match: url.pathname.match(route.pattern) }))
        .filter(result => result.match)
      const matched = pathMatches.find(({ route }) => route.method === request.method)

      if (!matched) {
        if (pathMatches.length) {
          response.setHeader('Allow', pathMatches.map(({ route }) => route.method).join(', '))
          throw new HttpError(405, 'Método não permitido para este caminho.')
        }
        throw new HttpError(404, 'Rota não encontrada.')
      }

      const user = await authorizeRequest(request, matched.route.access)
      const body = ['POST', 'PUT', 'PATCH'].includes(request.method)
        ? await readJsonBody(request)
        : {}

      await matched.route.handler({
        params: matched.match.groups
          ?? (matched.match[1] ? { id: matched.match[1] } : {}),
        query: Object.fromEntries(url.searchParams),
        body,
        request,
        user,
      }, response)
    } catch (error) {
      handleError(error, response)
    }
  })
}
