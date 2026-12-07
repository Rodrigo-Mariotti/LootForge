export function sendJson(response, status, data, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...headers,
  })

  if (status === 204) {
    response.end()
    return
  }

  response.end(JSON.stringify(data))
}
