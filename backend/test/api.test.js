import assert from "node:assert/strict";
import { after, before, test } from "node:test";

process.env.DB_NAME ??= "api_test";
process.env.DB_USER ??= "api_test";
process.env.JWT_ACCESS_SECRET ||= "unit-test-secret-with-at-least-32-bytes";

const [{ createApp }, { closeDatabase }, { createAccessToken }] = await Promise.all([
  import("../src/app.js"),
  import("../src/config/pgpConnection.js"),
  import("../src/utils/accessToken.js"),
]);
const { handleError } = await import("../src/middlewares/errorHandler.js");

const server = createApp();
const masterAuthorization = `Bearer ${createAccessToken({
  id: "4c3a4400-d5f8-4a80-8c3d-290fe5c42eaa",
  role: "master",
})}`;
const playerAuthorization = `Bearer ${createAccessToken({
  id: "4c3a4400-d5f8-4a80-8c3d-290fe5c42eab",
  role: "player",
})}`;
let baseUrl;

before(async () => {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await closeDatabase();
});

test("returns a JSON 404 for an unknown route", async () => {
  const response = await fetch(`${baseUrl}/api/unknown`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Rota não encontrada." });
});

test("returns 405 and allowed methods for a known path", async () => {
  const response = await fetch(`${baseUrl}/api/sources`, { method: "PUT" });

  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "GET, POST");
  assert.deepEqual(await response.json(), {
    error: "Método não permitido para este caminho.",
  });
});

test("rejects request bodies without the JSON content type", async () => {
  const response = await fetch(`${baseUrl}/api/sources`, {
    method: "POST",
    headers: { "Content-Type": "text/plain", Authorization: masterAuthorization },
    body: "{}",
  });

  assert.equal(response.status, 415);
  assert.deepEqual(await response.json(), {
    error: "Envie o corpo da requisição como application/json.",
  });
});

test("returns 400 for malformed JSON", async () => {
  const response = await fetch(`${baseUrl}/api/sources`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: masterAuthorization },
    body: "{",
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "O corpo da requisição contém JSON inválido.",
  });
});

test("returns validation errors before accessing the database", async () => {
  const response = await fetch(`${baseUrl}/api/sources`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: masterAuthorization },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "name precisa conter de 1 a 100 caracteres.",
  });
});

test("maps PostgreSQL constraint errors without exposing database details", () => {
  for (const [code, expectedStatus, expectedMessage] of [
    ["23503", 400, "Os dados não atendem às regras do banco de dados."],
    ["23514", 400, "Os dados não atendem às regras do banco de dados."],
    ["23505", 409, "Já existe um registro com esses dados."],
  ]) {
    let status;
    let body;
    const response = {
      writeHead(value) {
        status = value;
      },
      end(value) {
        body = JSON.parse(value);
      },
    };

    handleError(
      Object.assign(new Error("private database detail"), {
        code,
        detail: "private database detail",
      }),
      response,
    );

    assert.equal(status, expectedStatus);
    assert.deepEqual(body, { error: expectedMessage });
    assert.equal(JSON.stringify(body).includes("private database detail"), false);
  }
});

test("rejects invalid nested published-loot items before database access", async () => {
  const response = await fetch(`${baseUrl}/api/published-loots`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: masterAuthorization },
    body: JSON.stringify({
      configSnapshot: {},
      items: [
        {
          position: 0,
          nameSnapshot: "Item de teste",
          categorySnapshot: "Categoria inválida",
          raritySnapshot: "Comum",
        },
      ],
    }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "categorySnapshot contém um valor inválido.",
  });
});

test("rejects item values that exceed PostgreSQL numeric precision before database access", async () => {
  const response = await fetch(`${baseUrl}/api/items`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: masterAuthorization,
    },
    body: JSON.stringify({
      name: "Item fora do limite",
      category: "Arma",
      rarity: "Comum",
      sourceId: "4c3a4400-d5f8-4a80-8c3d-290fe5c42eaa",
      description: "Teste de limite numérico",
      valueGp: 100_000_000,
    }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "valueGp precisa ser um número válido entre 0 e 99999999.9999.",
  });
});

test("rejects published loot values that exceed PostgreSQL numeric precision before database access", async () => {
  const response = await fetch(`${baseUrl}/api/published-loots`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: masterAuthorization,
    },
    body: JSON.stringify({
      configSnapshot: {},
      goldGp: 100_000_000,
    }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "goldGp precisa ser um número entre 0 e 99999999.9999.",
  });
});

test("rejects invalid source filters before database access", async () => {
  const response = await fetch(`${baseUrl}/api/items?sourceId=not-a-uuid`);

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "O identificador precisa ser um UUID válido.",
  });
});

test("allows CORS preflight only from the configured frontend origin", async () => {
  const allowed = await fetch(`${baseUrl}/api/sources`, {
    method: "OPTIONS",
    headers: { Origin: "http://localhost:5173" },
  });
  const denied = await fetch(`${baseUrl}/api/sources`, {
    method: "OPTIONS",
    headers: { Origin: "https://other.example" },
  });

  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173");
  assert.equal(allowed.headers.get("access-control-allow-credentials"), "true");
  assert.match(allowed.headers.get("access-control-allow-headers"), /Authorization/);
  assert.equal(denied.status, 403);
  assert.equal(denied.headers.get("access-control-allow-origin"), null);
});

test("requires authentication for protected API routes", async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`);

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    error: "Autenticação necessária ou token inválido.",
  });
});

test("requires authentication for dashboard summaries", async () => {
  const response = await fetch(`${baseUrl}/api/dashboard`);

  assert.equal(response.status, 401);
});

test("rejects stateful auth requests from untrusted origins", async () => {
  const response = await fetch(`${baseUrl}/api/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://other.example",
      Cookie: "lootforge_refresh=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    },
    body: "{}",
  });

  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), {
    error: "Origem não autorizada para esta sessão.",
  });
});

test("does not allow public registration to choose a privileged role", async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      displayName: "Tentativa de Mestre",
      email: "role-test@example.invalid",
      password: "password-too-short",
      role: "master",
    }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "Campos não aceitos: role.",
  });
});

test("allows only master users to mutate catalog resources", async () => {
  const response = await fetch(`${baseUrl}/api/sources`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: playerAuthorization,
    },
    body: JSON.stringify({}),
  });

  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), {
    error: "Apenas usuários Mestre podem executar esta operação.",
  });
});
