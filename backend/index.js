import { createApp } from './src/app.js'
import { closeDatabase, db } from './src/config/pgpConnection.js'
import { assertAccessTokenConfiguration } from './src/utils/accessToken.js'

const port = Number(process.env.PORT ?? 3001)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT precisa ser um número entre 1 e 65535.')
}

const server = createApp()

try {
  assertAccessTokenConfiguration()
  await db.one('SELECT 1')
  server.listen(port, () => {
    console.log(`API disponível em http://localhost:${port}`)
  })
} catch (error) {
  console.error('Não foi possível iniciar a API ou conectar ao PostgreSQL.', error)
  await closeDatabase()
  process.exitCode = 1
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(async error => {
      try {
        await closeDatabase()
        if (error) {
          console.error('Falha ao encerrar o servidor.', error)
          process.exitCode = 1
        }
      } catch (closeError) {
        console.error('Falha ao encerrar conexões do PostgreSQL.', closeError)
        process.exitCode = 1
      }
    })
  })
}
