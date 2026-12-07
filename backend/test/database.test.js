import assert from "node:assert/strict";
import { after, before, test } from "node:test";

if (!process.env.DB_NAME?.endsWith("_test")) {
  throw new Error("Os testes de integração exigem um DB_NAME terminado em _test.");
}

process.env.JWT_ACCESS_SECRET ||= "database-test-secret-with-at-least-32-bytes";

const [{ createApp }, { closeDatabase, db }, { createAccessToken }] = await Promise.all([
  import("../src/app.js"),
  import("../src/config/pgpConnection.js"),
  import("../src/utils/accessToken.js"),
]);

const server = createApp();
let baseUrl;
let masterAuthorization;
let createdMasterId;

async function request(path, method = "GET", body) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      Authorization: masterAuthorization,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    response,
    data: response.status === 204 ? null : await response.json(),
  };
}

async function removeIfCreated(path, id) {
  if (!id) return;
  const { response } = await request(`${path}/${id}`, "DELETE");
  assert.ok([204, 404].includes(response.status), `Falha ao limpar ${path}/${id}.`);
}

before(async () => {
  const database = await db.one("SELECT current_database() AS name");
  assert.equal(database.name, process.env.DB_NAME);

  const tables = await db.one(`
    SELECT
      to_regclass('sources') IS NOT NULL AS sources,
      to_regclass('items') IS NOT NULL AS items,
      to_regclass('presets') IS NOT NULL AS presets,
      to_regclass('published_loots') IS NOT NULL AS published_loots,
      to_regclass('published_loot_items') IS NOT NULL AS published_loot_items,
      to_regclass('published_loot_items') IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM information_schema.columns
          WHERE table_name = 'published_loot_items'
            AND column_name = 'catalog_description_snapshot'
        ) AS catalog_description_snapshot,
      to_regclass('auth_refresh_tokens') IS NOT NULL AS auth_refresh_tokens
  `);
  assert.ok(Object.values(tables).every(Boolean), "Aplique o schema antes dos testes.");

  let master = await db.oneOrNone("SELECT id FROM users WHERE role = 'master' LIMIT 1");
  if (!master) {
    master = await db.one(
      `INSERT INTO users (email, display_name, password_hash, role)
       VALUES ($1, $2, $3, 'master')
       RETURNING id`,
      [
        `${crypto.randomUUID()}@integration-test.invalid`,
        "Mestre de integração",
        "unused-test-hash",
      ],
    );
    createdMasterId = master.id;
  }
  masterAuthorization = `Bearer ${createAccessToken({ id: master.id, role: "master" })}`;

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server.listening) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (createdMasterId) {
    await db.none("DELETE FROM users WHERE id = $1", [createdMasterId]);
  }
  await closeDatabase();
});

test("supports persistent CRUD across sources, items, presets, and published loots", async () => {
  const unique = `api-test-${crypto.randomUUID()}`;
  let sourceId;
  let itemId;
  let presetId;
  let lootId;
  let standaloneLootItemId;

  try {
    const sourceCreated = await request("/api/sources", "POST", {
      name: `${unique}-source`,
    });

    test("registers players, rotates refresh sessions, and revokes them on logout or reuse", async () => {
      const email = `${crypto.randomUUID()}@integration-test.invalid`;
      const password = "integration-test-password";
      const registration = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: "Jogador de teste", email, password }),
      });
      const registered = await registration.json();
      assert.equal(registration.status, 201);
      assert.equal(registered.user.role, "player");
      assert.equal("password_hash" in registered.user, false);
      const firstCookie = registration.headers.get("set-cookie").split(";")[0];

      try {
        const profile = await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Authorization: `Bearer ${registered.accessToken}` },
        });
        assert.equal(profile.status, 200);
        assert.equal((await profile.json()).user.email, email);

        const forbiddenWrite = await fetch(`${baseUrl}/api/sources`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${registered.accessToken}`,
          },
          body: JSON.stringify({ name: "Jogador não autorizado" }),
        });
        assert.equal(forbiddenWrite.status, 403);

        const rotated = await fetch(`${baseUrl}/api/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: firstCookie },
          body: "{}",
        });
        assert.equal(rotated.status, 200);
        const rotatedSession = await rotated.json();
        assert.equal(rotatedSession.user.email, email);
        const secondCookie = rotated.headers.get("set-cookie").split(";")[0];
        assert.notEqual(secondCookie, firstCookie);

        const reused = await fetch(`${baseUrl}/api/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: firstCookie },
          body: "{}",
        });
        assert.equal(reused.status, 401);

        const revokedFamily = await fetch(`${baseUrl}/api/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: secondCookie },
          body: "{}",
        });
        assert.equal(revokedFamily.status, 401);

        const login = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        assert.equal(login.status, 200);
        const loggedIn = await login.json();
        const loginCookie = login.headers.get("set-cookie").split(";")[0];

        const logout = await fetch(`${baseUrl}/api/auth/logout`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: loginCookie },
          body: "{}",
        });
        assert.equal(logout.status, 204);
        assert.match(logout.headers.get("set-cookie"), /Max-Age=0/);

        const afterLogout = await fetch(`${baseUrl}/api/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: loginCookie },
          body: "{}",
        });
        assert.equal(afterLogout.status, 401);
        assert.ok(loggedIn.accessToken);
      } finally {
        await db.none("DELETE FROM users WHERE email = $1", [email]);
      }
    });
    assert.equal(sourceCreated.response.status, 201);
    sourceId = sourceCreated.data.id;
    assert.match(sourceCreated.response.headers.get("location"), new RegExp(sourceId));

    const duplicateSource = await request("/api/sources", "POST", {
      name: `${unique}-source`,
    });
    assert.equal(duplicateSource.response.status, 409);
    assert.deepEqual(duplicateSource.data, {
      error: "Já existe um registro com esses dados.",
    });

    const sourceFound = await request(`/api/sources/${sourceId}`);
    assert.equal(sourceFound.response.status, 200);
    assert.equal(sourceFound.data.name, `${unique}-source`);

    const sourceUpdated = await request(`/api/sources/${sourceId}`, "PATCH", {
      name: `${unique}-source-updated`,
    });
    assert.equal(sourceUpdated.response.status, 200);
    assert.equal(sourceUpdated.data.name, `${unique}-source-updated`);

    const sourceList = await request(`/api/sources?search=${encodeURIComponent(unique)}`);
    assert.ok(sourceList.data.sources.some((source) => source.id === sourceId));

    const presetCreated = await request("/api/presets", "POST", {
      name: `${unique}-preset`,
      config: { rarity: ["Comum"] },
    });
    assert.equal(presetCreated.response.status, 201);
    presetId = presetCreated.data.id;

    const presetFound = await request(`/api/presets/${presetId}`);
    assert.equal(presetFound.response.status, 200);
    assert.deepEqual(presetFound.data.config, { rarity: ["Comum"] });

    const presetUpdated = await request(`/api/presets/${presetId}`, "PATCH", {
      color: "Azul",
    });
    assert.equal(presetUpdated.response.status, 200);
    assert.equal(presetUpdated.data.color, "Azul");

    const presetList = await request(`/api/presets?search=${encodeURIComponent(unique)}`);
    assert.ok(presetList.data.presets.some((preset) => preset.id === presetId));

    const itemCreated = await request("/api/items", "POST", {
      name: `${unique}-item`,
      category: "Arma",
      rarity: "Comum",
      sourceId,
      description: "Item temporário para teste de integração.",
    });
    assert.equal(itemCreated.response.status, 201);
    itemId = itemCreated.data.id;

    const itemFound = await request(`/api/items/${itemId}`);
    assert.equal(itemFound.response.status, 200);
    assert.equal(itemFound.data.sourceId, sourceId);

    const itemUpdated = await request(`/api/items/${itemId}`, "PATCH", {
      valueGp: 12.5,
    });
    assert.equal(itemUpdated.response.status, 200);
    assert.equal(itemUpdated.data.valueGp, 12.5);

    const itemList = await request(
      `/api/items?search=${encodeURIComponent(unique)}&category=Arma&sourceId=${sourceId}&sort=value&order=desc`,
    );
    assert.ok(itemList.data.items.some((item) => item.id === itemId));

    const dashboard = await fetch(`${baseUrl}/api/dashboard`, {
      headers: { Authorization: masterAuthorization },
    });
    assert.equal(dashboard.status, 200);
    const dashboardData = await dashboard.json();
    assert.ok(dashboardData.counts.items >= 1);
    assert.ok(Array.isArray(dashboardData.recentLoots));

    const relationCreated = await request("/api/preset-sources", "POST", {
      presetId,
      sourceId,
    });
    assert.equal(relationCreated.response.status, 201);

    const relationFound = await request(`/api/preset-sources/${presetId}/${sourceId}`);
    assert.equal(relationFound.response.status, 200);
    assert.equal(relationFound.data.sourceId, sourceId);

    const relationList = await request(`/api/preset-sources?presetId=${presetId}`);
    assert.ok(relationList.data.presetSources.some((relation) => relation.sourceId === sourceId));

    const lootCreated = await request("/api/published-loots", "POST", {
      name: `${unique}-loot`,
      presetId,
      configSnapshot: { rarity: ["Comum"] },
      goldGp: 25,
      items: [
        {
          catalogItemId: itemId,
          position: 0,
          quantity: 1,
          nameSnapshot: `${unique}-item`,
          categorySnapshot: "Arma",
          raritySnapshot: "Comum",
          catalogDescriptionSnapshot: "Descrição do acervo para snapshot.",
          publishedDescription: "Descrição para jogadores.",
        },
      ],
    });
    assert.equal(lootCreated.response.status, 201);
    lootId = lootCreated.data.id;
    assert.equal(lootCreated.data.items.length, 1);
    assert.equal(
      lootCreated.data.items[0].catalogDescriptionSnapshot,
      "Descrição do acervo para snapshot.",
    );
    const publicLootList = await fetch(`${baseUrl}/api/published-loots?search=${encodeURIComponent(unique)}`);
    const publicLootData = await publicLootList.json();
    assert.equal(publicLootList.status, 200);
    assert.equal(
      "catalogDescriptionSnapshot" in publicLootData.publishedLoots[0].items[0],
      false,
    );
    const updatedDashboard = await fetch(`${baseUrl}/api/dashboard`, {
      headers: { Authorization: masterAuthorization },
    });
    const updatedDashboardData = await updatedDashboard.json();
    assert.equal(updatedDashboard.status, 200);
    assert.ok(updatedDashboardData.counts.publishedLoots >= dashboardData.counts.publishedLoots + 1);
    assert.ok(updatedDashboardData.totalValueGp >= dashboardData.totalValueGp + 25);

    const lootFound = await request(`/api/published-loots/${lootId}`);
    assert.equal(lootFound.response.status, 200);
    assert.equal(lootFound.data.items[0].catalogItemId, itemId);

    const lootUpdated = await request(`/api/published-loots/${lootId}`, "PATCH", {
      goldGp: 40,
      items: [
        {
          position: 0,
          quantity: 2,
          nameSnapshot: `${unique}-item-updated`,
          categorySnapshot: "Arma",
          raritySnapshot: "Raro",
        },
      ],
    });
    assert.equal(lootUpdated.response.status, 200);
    assert.equal(lootUpdated.data.goldGp, 40);
    assert.equal(lootUpdated.data.items[0].quantity, 2);

    const lootList = await request(`/api/published-loots?search=${encodeURIComponent(unique)}`);
    assert.ok(lootList.data.publishedLoots.some((loot) => loot.id === lootId));

    const childList = await request(`/api/published-loot-items?lootId=${lootId}`);
    assert.equal(childList.data.total, 1);
    standaloneLootItemId = childList.data.items[0].id;

    const childUpdated = await request(
      `/api/published-loot-items/${standaloneLootItemId}`,
      "PATCH",
      { quantity: 3 },
    );
    assert.equal(childUpdated.response.status, 200);
    assert.equal(childUpdated.data.quantity, 3);

    const childFound = await request(`/api/published-loot-items/${standaloneLootItemId}`);
    assert.equal(childFound.response.status, 200);

    const childDeleted = await request(
      `/api/published-loot-items/${standaloneLootItemId}`,
      "DELETE",
    );
    assert.equal(childDeleted.response.status, 204);
    standaloneLootItemId = undefined;

    const lootDeleted = await request(`/api/published-loots/${lootId}`, "DELETE");
    assert.equal(lootDeleted.response.status, 204);
    lootId = undefined;

    const itemDeleted = await request(`/api/items/${itemId}`, "DELETE");
    assert.equal(itemDeleted.response.status, 204);
    itemId = undefined;

    const relationDeleted = await request(`/api/preset-sources/${presetId}/${sourceId}`, "DELETE");
    assert.equal(relationDeleted.response.status, 204);

    const presetDeleted = await request(`/api/presets/${presetId}`, "DELETE");
    assert.equal(presetDeleted.response.status, 204);
    presetId = undefined;

    const sourceDeleted = await request(`/api/sources/${sourceId}`, "DELETE");
    assert.equal(sourceDeleted.response.status, 204);
    sourceId = undefined;
  } finally {
    await removeIfCreated("/api/published-loots", lootId);
    await removeIfCreated("/api/published-loot-items", standaloneLootItemId);
    await removeIfCreated("/api/items", itemId);
    await removeIfCreated("/api/presets", presetId);
    await removeIfCreated("/api/sources", sourceId);
  }
});
