import { HttpError } from '../errors/httpError.js'

const maxBodyBytes = 1024 * 1024

export async function readJsonBody(request) {
  const contentType = request.headers['content-type'] ?? ''
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new HttpError(415, 'Envie o corpo da requisição como application/json.')
  }

  const chunks = []
  let size = 0

  for await (const chunk of request) {
    size += chunk.length
    if (size > maxBodyBytes) {
      throw new HttpError(413, 'O corpo da requisição excede o limite permitido.')
    }
    chunks.push(chunk)
  }

  if (size === 0) return {}

  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new HttpError(400, 'O corpo JSON precisa ser um objeto.')
    }
    return body
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw new HttpError(400, 'O corpo da requisição contém JSON inválido.')
  }
}
