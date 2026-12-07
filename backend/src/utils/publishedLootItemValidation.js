import { HttpError } from "../errors/httpError.js";
import {
  assertAllowedFields,
  validateEnum,
  validateNumber,
  validateText,
  validateUuid,
} from "./validation.js";

const categories = [
  "Anel",
  "Arma",
  "Armadura",
  "Cajado",
  "Cetro",
  "Equipamento",
  "Item Maravilhoso",
  "Pergaminho",
  "Poção",
  "Varinha",
];
const rarities = ["Mundano", "Comum", "Incomum", "Raro", "Muito Raro", "Lendário", "Artefato"];
const itemFields = new Set([
  "lootId",
  "catalogItemId",
  "position",
  "quantity",
  "nameSnapshot",
  "categorySnapshot",
  "raritySnapshot",
  "catalogDescriptionSnapshot",
  "publishedDescription",
]);

export function validatePublishedLootItem(body, { partial = false, includeLootId = true } = {}) {
  const allowedFields = includeLootId
    ? itemFields
    : new Set([...itemFields].filter((field) => field !== "lootId"));
  assertAllowedFields(body, allowedFields);
  const item = {};

  if (includeLootId && (body.lootId !== undefined || !partial)) {
    item.lootId = validateUuid(body.lootId, "lootId");
  }
  if (body.catalogItemId !== undefined || !partial) {
    item.catalogItemId = validateUuid(body.catalogItemId ?? null, "catalogItemId", {
      nullable: true,
    });
  }
  if (body.position !== undefined || !partial) {
    item.position = validateNumber(body.position, "position", {
      minimum: 0,
      integer: true,
    });
  }
  if (body.quantity !== undefined || !partial) {
    item.quantity = validateNumber(body.quantity ?? 1, "quantity", {
      minimum: 1,
      integer: true,
    });
  }
  if (body.nameSnapshot !== undefined || !partial) {
    item.nameSnapshot = validateText(body.nameSnapshot, "nameSnapshot", 150);
  }
  if (body.categorySnapshot !== undefined || !partial) {
    item.categorySnapshot = validateEnum(body.categorySnapshot, "categorySnapshot", categories);
  }
  if (body.raritySnapshot !== undefined || !partial) {
    item.raritySnapshot = validateEnum(body.raritySnapshot, "raritySnapshot", rarities);
  }
  if (body.catalogDescriptionSnapshot !== undefined || !partial) {
    item.catalogDescriptionSnapshot = validateText(
      body.catalogDescriptionSnapshot ?? null,
      "catalogDescriptionSnapshot",
      100000,
      { optional: partial, nullable: true, allowEmpty: true },
    );
  }
  if (body.publishedDescription !== undefined || !partial) {
    item.publishedDescription = validateText(
      body.publishedDescription ?? null,
      "publishedDescription",
      100000,
      { optional: partial, nullable: true, allowEmpty: true },
    );
  }
  if (partial && !Object.keys(item).length) {
    throw new HttpError(400, "Informe ao menos um campo para atualizar.");
  }
  return item;
}
