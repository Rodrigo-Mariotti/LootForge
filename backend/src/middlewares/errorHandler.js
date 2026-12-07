import { HttpError } from '../errors/httpError.js'
import { sendJson } from '../views/jsonView.js'

export function handleError(error, response) {
  if (error instanceof HttpError) {
    sendJson(response, error.status, { error: error.message })
    return
  }

  if (error?.code === '23503' || error?.code === '23514') {
    sendJson(response, 400, { error: 'Os dados não atendem às regras do banco de dados.' })
    return
  }

  if (error?.code === '23505') {
    sendJson(response, 409, { error: 'Já existe um registro com esses dados.' })
    return
  }

  console.error('Falha ao processar requisição da API.', error)
  sendJson(response, 500, { error: 'Ocorreu uma falha interna ao processar a requisição.' })
}
