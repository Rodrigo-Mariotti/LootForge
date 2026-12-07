import * as publishedLootModel from "../models/publishedLootModel.js";
import { HttpError } from "../errors/httpError.js";
import {
  presentPublishedLootDetail,
  presentPublishedLootList,
} from "../views/publishedLootView.js";
import { sendJson } from "../views/jsonView.js";
import { validatePublishedLootItem } from "../utils/publishedLootItemValidation.js";
import {
  assertAllowedFields,
  validateNumber,
  validateObject,
  validatePagination,
  validateText,
  validateUuid,
} from "../utils/validation.js";

const fields = new Set([
  "name",
  "presetId",
  "configSnapshot",
  "goldGp",
  "gemsGp",
  "artGp",
  "items",
]);

function validateLoot(body, partial = false) {
  assertAllowedFields(body, fields);
  const loot = {};

  if (body.name !== undefined || !partial) {
    loot.name = validateText(body.name ?? null, "name", 150, {
      optional: partial,
      nullable: true,
    });
  }
  if (body.presetId !== undefined || !partial) {
    loot.presetId = validateUuid(body.presetId ?? null, "presetId", {
      optional: partial,
      nullable: true,
    });
  }
  if (body.configSnapshot !== undefined || !partial) {
    loot.configSnapshot = validateObject(body.configSnapshot, "configSnapshot");
  }
  for (const field of ["goldGp", "gemsGp", "artGp"]) {
    if (body[field] !== undefined || !partial) {
      loot[field] = validateNumber(body[field] ?? 0, field, {
        minimum: 0,
        maximum: 99_999_999.9999,
      });
    }
  }
  if (body.items !== undefined || !partial) {
    const items = body.items === undefined ? [] : body.items;
    if (!Array.isArray(items)) throw new HttpError(400, "items precisa ser uma lista.");
    loot.items = items.map((item) =>
      validatePublishedLootItem(validateObject(item, "items"), { includeLootId: false }),
    );
  }
  if (partial && !Object.keys(loot).length) {
    throw new HttpError(400, "Informe ao menos um campo para atualizar.");
  }
  return loot;
}

export async function list({ query, user }, response) {
  const pagination = validatePagination(query);
  const result = await publishedLootModel.list({
    search: query.search?.trim(),
    ...pagination,
  });
  sendJson(response, 200, presentPublishedLootList(result, { includeCatalogSnapshot: user?.role === "master" }));
}

export async function find({ params, user }, response) {
  const loot = await publishedLootModel.findById(validateUuid(params.id));
  if (!loot) throw new HttpError(404, "Loot divulgado não encontrado.");
  sendJson(response, 200, presentPublishedLootDetail(loot, { includeCatalogSnapshot: user?.role === "master" }));
}

export async function create({ body, user }, response) {
  const validatedLoot = validateLoot(body);
  validatedLoot.publishedBy = user.id;
  const loot = await publishedLootModel.create(validatedLoot);
  sendJson(response, 201, presentPublishedLootDetail(loot, { includeCatalogSnapshot: true }), {
    Location: `/api/published-loots/${loot.id}`,
  });
}

export async function update({ params, body }, response) {
  const loot = await publishedLootModel.update(validateUuid(params.id), validateLoot(body, true));
  if (!loot) throw new HttpError(404, "Loot divulgado não encontrado.");
  sendJson(response, 200, presentPublishedLootDetail(loot, { includeCatalogSnapshot: true }));
}

export async function remove({ params }, response) {
  const loot = await publishedLootModel.remove(validateUuid(params.id));
  if (!loot) throw new HttpError(404, "Loot divulgado não encontrado.");
  sendJson(response, 204);
}
