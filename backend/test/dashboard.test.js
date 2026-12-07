import assert from "node:assert/strict";
import { test } from "node:test";

const { presentDashboard } = await import("../src/views/dashboardView.js");
const { presentPublishedLootDetail } = await import("../src/views/publishedLootView.js");

test("presents dashboard counts and PostgreSQL numeric summaries", () => {
  assert.deepEqual(
    presentDashboard({
      sources: 2,
      items: 12,
      presets: 3,
      published_loots: 4,
      published_loot_items: 9,
      total_value_gp: "125.50",
      recentLoots: [
        {
          id: "loot-id",
          name: "Tesouro",
          publishedAt: "2026-12-06T12:00:00.000Z",
          goldGp: "100.00",
          gemsGp: "20.00",
          artGp: "5.50",
          itemCount: 2,
        },
      ],
    }),
    {
      counts: {
        sources: 2,
        items: 12,
        presets: 3,
        publishedLoots: 4,
        publishedLootItems: 9,
      },
      totalValueGp: 125.5,
      recentLoots: [
        {
          id: "loot-id",
          name: "Tesouro",
          publishedAt: "2026-12-06T12:00:00.000Z",
          goldGp: 100,
          gemsGp: 20,
          artGp: 5.5,
          itemCount: 2,
        },
      ],
    },
  );
});

test("keeps the catalog description snapshot private from public loot responses", () => {
  const loot = {
    id: "loot-id",
    items: [{ catalogDescriptionSnapshot: "Descrição restrita.", publishedDescription: "Descrição pública." }],
  };

  assert.equal(
    "catalogDescriptionSnapshot" in presentPublishedLootDetail(loot).items[0],
    false,
  );
  assert.equal(
    presentPublishedLootDetail(loot, { includeCatalogSnapshot: true }).items[0]
      .catalogDescriptionSnapshot,
    "Descrição restrita.",
  );
});
