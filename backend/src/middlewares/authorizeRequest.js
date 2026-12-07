import { HttpError } from "../errors/httpError.js";
import { verifyAccessToken } from "../utils/accessToken.js";

export function authorizeRequest(request, access) {
  if (!access) return null;

  const authorization = request.headers.authorization;
  const match =
    typeof authorization === "string" ? authorization.match(/^Bearer ([A-Za-z0-9_.-]+)$/) : null;
  const user = match ? verifyAccessToken(match[1]) : null;
  if (!user) throw new HttpError(401, "Autenticação necessária ou token inválido.");
  if (access === "master" && user.role !== "master") {
    throw new HttpError(403, "Apenas usuários Mestre podem executar esta operação.");
  }
  return user;
}
