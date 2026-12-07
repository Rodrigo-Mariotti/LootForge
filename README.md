# Gerador de Loot TTRPG D&D 5.5e

Aplicação frontend em React, Vite e Tailwind CSS com API HTTP em Node.js e
PostgreSQL. Login, acervo, presets, loots divulgados e dashboard usam a API;
apenas preferências visuais ficam em `localStorage`.

## Estrutura

- `src/main.jsx`: ponto de entrada e montagem do React.
- `src/pages/LootApp.jsx`: interface autenticada do gerador, acervo, presets e histórico.
- `src/loot/treasureTables.js`: rolagens e regras de tesouro individual e acumulado.
- `src/pages/Login.jsx`: login e cadastro de jogadores integrados à API.
- `src/services/authApi.js`: chamadas de autenticação; mantém o token de acesso
  apenas em memória.
- `src/services/api.js`: chamadas autenticadas e paginação das entidades da API.
- `src/styles/global.css`: estilos globais e importação do Tailwind CSS.
- `backend/index.js`: ponto de entrada da API.
- `backend/src/config/pgpConnection.js`: conexão única com PostgreSQL via pg-promise.
- `backend/src/models/`: queries e acesso a dados.
- `backend/src/controllers/`: validação e orquestração das requisições.
- `backend/src/routes/`: mapeamento de URLs para controllers, sem Express.
- `backend/src/views/`: serialização das respostas JSON.
- `backend/src/middlewares/`: leitura do corpo JSON e tratamento centralizado de erros.
- `backend/src/utils/accessToken.js`: criação e validação de JWTs de acesso.
- `backend/src/utils/password.js`: hash e verificação de senhas com scrypt.
- `backend/scripts/createMaster.js`: provisionamento inicial do usuário Mestre.
- `public/`: arquivos estáticos.
- `database/migrations/001_initial_schema.sql`,
  `002_auth_refresh_tokens.sql` e `003_catalog_description_snapshots.sql`:
  schema, sessões de autenticação e snapshots do acervo para loots divulgados.
- `database/seeds/items_db.csv`: acervo de itens carregado pelo script SQL.

## Primeira instalação

Execute os passos abaixo uma vez após obter o projeto. Todos os comandos são
executados na raiz do projeto, a pasta que contém `package.json`.

### 1. Instale os pré-requisitos

- Node.js 22.12 ou superior e npm.
- PostgreSQL 13 ou superior, com o serviço em execução, e o cliente `psql`.
- OpenSSL para gerar o segredo JWT.

Confira as instalações com `node --version`, `npm --version` e
`psql --version`. No Linux com systemd, se necessário, inicie o PostgreSQL com
`sudo systemctl start postgresql`. Os comandos PostgreSQL abaixo são exemplos
para Linux com o usuário administrativo local `postgres`; em outra instalação,
use um usuário administrador equivalente.

### 2. Instale as dependências e configure o ambiente

Na raiz do projeto:

```sh
npm ci
cp backend/.env.example backend/.env
```

Edite `backend/.env`:

- `DB_HOST`, `DB_PORT` e `DB_NAME`: endereço, porta e nome do banco. Os valores
  de exemplo são `127.0.0.1`, `5432` e `lootforge`.
- `DB_USER` e `DB_PASSWORD`: usuário PostgreSQL com permissão para acessar e
  modificar as tabelas do banco e sua senha. Se usar o usuário `postgres` do
  exemplo, configure a senha dele no PostgreSQL e informe-a em `DB_PASSWORD`.
- `JWT_ACCESS_SECRET`: segredo com pelo menos 32 bytes. Gere um valor com
  `openssl rand -base64 48` e copie a saída para esse campo.
- `PORT` e `FRONTEND_ORIGIN`: mantenha `3001` e `http://localhost:5173` para
  usar a configuração padrão.

Não publique o segredo nem os arquivos locais `backend/.env` e
`backend/.env.test`. Os arquivos `.env.example` e `.env.test.example` são apenas
modelos versionáveis.

### 3. Crie e prepare o banco de desenvolvimento

Para o nome `lootforge` usado no exemplo, crie o banco:

```sh
sudo -u postgres createdb lootforge
```

Aplique as três migrations na ordem, **a partir da raiz do projeto**:

```sh
sudo -u postgres psql -v ON_ERROR_STOP=1 -d lootforge -f database/migrations/001_initial_schema.sql
sudo -u postgres psql -v ON_ERROR_STOP=1 -d lootforge -f database/migrations/002_auth_refresh_tokens.sql
sudo -u postgres psql -v ON_ERROR_STOP=1 -d lootforge -f database/migrations/003_catalog_description_snapshots.sql
```

A primeira migration cria as tabelas e importa o CSV inicial do acervo; ela
precisa ser executada da raiz para encontrar `database/seeds/items_db.csv`.
Não repita a carga inicial em um banco já utilizado: ela atualiza itens que
tenham a mesma fonte e o mesmo nome. Se escolher outro nome de banco, substitua
`lootforge` nos comandos e em `DB_NAME`. Se as migrations forem executadas por
um usuário diferente de `DB_USER`, conceda a esse usuário as permissões
necessárias sobre as tabelas.

### 4. Crie a conta Mestre

Preencha `MASTER_EMAIL`, `MASTER_DISPLAY_NAME` e `MASTER_PASSWORD` em
`backend/.env`. Use uma senha com pelo menos 12 caracteres e no máximo 1024
bytes. Execute:

```sh
npm run create:master
```

Após a criação, remova `MASTER_PASSWORD` do arquivo. O sistema permite apenas
uma conta Mestre; execute esse comando somente para o provisionamento inicial.
O cadastro na página de login cria contas de Jogador, sem privilégios de Mestre.

## Inicialização diária

O PostgreSQL deve estar em execução. Abra **dois terminais** na raiz do projeto:

1. Inicie a API e mantenha o terminal aberto:

   ```sh
   npm run dev:api
   ```

   Aguarde a mensagem `API disponível em http://localhost:3001`.

2. No segundo terminal, inicie o frontend e mantenha-o aberto:

   ```sh
   npm run dev
   ```

3. Acesse `http://localhost:5173/`, entre com a conta Mestre ou crie uma conta
   de Jogador. O Vite encaminha as requisições `/api` para
   `http://127.0.0.1:3001`.

Para encerrar, pressione `Ctrl+C` em cada terminal. Não é necessário recriar o
banco, reaplicar as migrations ou executar `create:master` a cada inicialização.

Se a página em `localhost:5173` apresentar `ERR_CONNECTION_REFUSED`, verifique
se o terminal do Vite continua aberto. Se aparecer uma mensagem de falha ao
validar a sessão, confira se a API está em execução e leia os erros do terminal
da API. Caso a API não inicie, verifique o serviço PostgreSQL e as credenciais
de `backend/.env`. Se a porta 5173 estiver ocupada e o Vite escolher outra,
ajuste `FRONTEND_ORIGIN` para a origem exibida e reinicie a API. A configuração
de proxy padrão espera a API na porta 3001.

## Autenticação

`POST /api/auth/login` e `POST /api/auth/register` retornam o JWT de acesso no
corpo e definem um refresh token aleatório em cookie `HttpOnly`, `SameSite=Strict`
e restrito a `/api/auth`. O frontend mantém o JWT somente em memória e renova a
sessão usando o cookie. `POST /api/auth/logout` revoga a família de refresh
tokens; `GET /api/auth/me` retorna o usuário autenticado. Tokens de acesso
expiram em 15 minutos; refresh tokens são rotacionados e persistidos como hashes
no banco por até 7 dias. Senhas são armazenadas com scrypt do Node.js.

As leituras públicas do acervo e dos loots divulgados não exigem login. Todas
as operações de escrita nas entidades existentes exigem JWT de usuário Mestre;
o backend responde `401` para ausência/invalidez de autenticação e `403` para
perfil sem permissão. No modo de desenvolvimento, o Vite encaminha `/api` para
`http://127.0.0.1:3001`; para outra origem, configure `VITE_API_URL`.

## Geração de tesouro

O gerador utiliza as fórmulas de *Random Treasure Tables*, de XP to Level 3:
tesouro individual depende do tipo de criatura, chance, CR quando indicado,
APL e cenário; o tesouro acumulado usa a tabela por criatura, APL, metade
do APL arredondada para baixo e tamanho do grupo quando indicado. O cenário
não altera o tesouro acumulado. Cada dado é rolado independentemente.

O PDF não fornece a tabela de itens mágicos. Como alternativa, o sistema sorteia
do acervo filtrado, excluindo itens de raridade Mundano e permitindo itens
Comuns. Se não houver itens elegíveis, a prévia informa a quantidade pendente.
O PDF remete a tabelas externas para identificar gemas e objetos de arte: a
prévia informa os valores calculáveis e solicita consulta manual. Para
humanoides, informe manualmente o valor de arte após a consulta ao DMG; para
gigantes, o PDF sugere consultar os itens da bolsa em *Storm King's Thunder*.
O sistema não inventa conteúdo dessas tabelas. Presets antigos continuam
carregáveis, mas suas proporções personalizadas não afetam mais a geração.

Teste as regras do gerador com `npm run test:loot`.

## Testes automatizados da API

Os testes HTTP sem banco podem ser executados com:

```sh
npm run test:api:unit
```

Para executar também os testes CRUD persistentes, crie um banco separado para
testes, aplique nele a migration e configure suas credenciais:

```sh
sudo -u postgres createdb lootforge_api_test
sudo -u postgres psql -v ON_ERROR_STOP=1 -d lootforge_api_test \
  -f database/migrations/001_initial_schema.sql
sudo -u postgres psql -v ON_ERROR_STOP=1 -d lootforge_api_test \
  -f database/migrations/002_auth_refresh_tokens.sql
sudo -u postgres psql -v ON_ERROR_STOP=1 -d lootforge_api_test \
  -f database/migrations/003_catalog_description_snapshots.sql
cp backend/.env.test.example backend/.env.test
```

Edite `backend/.env.test` para usar um usuário PostgreSQL com acesso ao banco
`lootforge_api_test`, defina um `JWT_ACCESS_SECRET` com pelo menos 32 bytes e
então execute. Se usar um usuário diferente de `postgres`, conceda-lhe acesso
às tabelas criadas pelas migrations:

```sh
npm run test:api
```

A suíte de integração recusa qualquer banco cujo nome não termine em `_test`.
O banco de testes é independente do banco de desenvolvimento; não configure
`DB_NAME` com o nome do banco de desenvolvimento ou de produção.
