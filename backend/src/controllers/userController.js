import * as userModel from "../models/userModel.js";
import { HttpError } from "../errors/httpError.js";
import { presentUser } from "../views/userView.js";
import { sendJson } from "../views/jsonView.js";

export async function me({ user }, response) {
  const profile = await userModel.findById(user.id);
  if (!profile) throw new HttpError(401, "Sessão inválida ou expirada.");
  sendJson(response, 200, { user: presentUser(profile) }, { "Cache-Control": "no-store" });
}
