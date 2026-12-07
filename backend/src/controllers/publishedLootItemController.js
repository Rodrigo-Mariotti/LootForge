import * as publishedLootItemModel from "../models/publishedLootItemModel.js";
import { HttpError } from "../errors/httpError.js";
import {
  presentPublishedLootItemDetail,
  presentPublishedLootItemList,
} from "../views/publishedLootItemView.js";
import { sendJson } from "../views/jsonView.js";
import { validatePublishedLootItem } from "../utils/publishedLootItemValidation.js";
import { validatePagination, validateUuid } from "../utils/validation.js";

export async function list({ query, user }, response) {
  const pagination = validatePagination(query);
  const lootId = validateUuid(query.lootId, "lootId", { optional: true });
  const result = await publishedLootItemModel.list({ lootId, ...pagination });
  sendJson(response, 200, presentPublishedLootItemList(result, { includeCatalogSnapshot: user?.role === "master" }));
}

export async function find({ params, user }, response) {
  const item = await publishedLootItemModel.findById(validateUuid(params.id));
  if (!item) throw new HttpError(404, "Item divulgado não encontrado.");
  sendJson(response, 200, presentPublishedLootItemDetail(item, { includeCatalogSnapshot: user?.role === "master" }));
}

export async function create({ body }, response) {
  const item = await publishedLootItemModel.create(validatePublishedLootItem(body));
  sendJson(response, 201, presentPublishedLootItemDetail(item, { includeCatalogSnapshot: true }), {
    Location: `/api/published-loot-items/${item.id}`,
  });
}

export async function update({ params, body }, response) {
  const item = await publishedLootItemModel.update(
    validateUuid(params.id),
    validatePublishedLootItem(body, { partial: true }),
  );
  if (!item) throw new HttpError(404, "Item divulgado não encontrado.");
  sendJson(response, 200, presentPublishedLootItemDetail(item, { includeCatalogSnapshot: true }));
}

export async function remove({ params }, response) {
  const item = await publishedLootItemModel.remove(validateUuid(params.id));
  if (!item) throw new HttpError(404, "Item divulgado não encontrado.");
  sendJson(response, 204);
}
