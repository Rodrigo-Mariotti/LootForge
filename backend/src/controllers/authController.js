import { randomUUID, createHash } from "node:crypto";
import * as authModel from "../models/authModel.js";
import * as userModel from "../models/userModel.js";
import { HttpError } from "../errors/httpError.js";
import { sendJson } from "../views/jsonView.js";
import { presentUser } from "../views/userView.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import {
  accessTokenLifetimeSeconds,
  createAccessToken,
  createRefreshToken,
  refreshTokenLifetimeSeconds,
} from "../utils/accessToken.js";
import { assertAllowedFields } from "../utils/validation.js";

const refreshCookie = "lootforge_refresh";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(value) {
  if (typeof value !== "string" || value.trim().length > 255 || !emailPattern.test(value.trim())) {
    throw new HttpError(400, "Informe um endereço de e-mail válido.");
  }
  return value.trim().toLowerCase();
}

function validatePassword(value, { registration = false } = {}) {
  if (typeof value !== "string" || Buffer.byteLength(value, "utf8") > 1024) {
    throw new HttpError(400, "A senha deve conter no máximo 1024 bytes.");
  }
  if (registration && value.length < 12) {
    throw new HttpError(400, "A senha deve conter ao menos 12 caracteres.");
  }
  if (!value.length) throw new HttpError(400, "Informe a senha.");
  return value;
}

function validateRegistration(body) {
  assertAllowedFields(body, new Set(["displayName", "email", "password"]));
  if (
    typeof body.displayName !== "string" ||
    body.displayName.trim().length < 1 ||
    body.displayName.trim().length > 100
  ) {
    throw new HttpError(400, "displayName precisa conter de 1 a 100 caracteres.");
  }
  return {
    displayName: body.displayName.trim(),
    email: validateEmail(body.email),
    password: validatePassword(body.password, { registration: true }),
  };
}

function digestRefreshToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function readRefreshCookie(request) {
  const cookie = request.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${refreshCookie}=`));
  const token = cookie?.slice(refreshCookie.length + 1);
  return token && /^[A-Za-z0-9_-]{64}$/.test(token) ? token : null;
}

function assertTrustedOrigin(request) {
  const origin = request.headers.origin;
  const frontendOrigin = process.env.FRONTEND_ORIGIN ?? "http://localhost:5173";
  if (origin && origin !== frontendOrigin) {
    throw new HttpError(403, "Origem não autorizada para esta sessão.");
  }
}

function cookieHeader(token, { clear = false } = {}) {
  const parts = [
    `${refreshCookie}=${clear ? "" : token}`,
    "HttpOnly",
    "Path=/api/auth",
    "SameSite=Strict",
    `Max-Age=${clear ? 0 : refreshTokenLifetimeSeconds}`,
  ];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

function issueTokens(user) {
  const refreshToken = createRefreshToken();
  const familyId = randomUUID();
  const accessToken = createAccessToken(user);
  return {
    refreshToken,
    familyId,
    accessToken,
    expiresAt: new Date(Date.now() + refreshTokenLifetimeSeconds * 1000),
  };
}

async function startSession(user, response, status = 200) {
  const session = issueTokens(user);
  await authModel.createRefreshSession({
    userId: user.id,
    familyId: session.familyId,
    tokenHash: digestRefreshToken(session.refreshToken),
    expiresAt: session.expiresAt,
  });
  sendJson(
    response,
    status,
    {
      accessToken: session.accessToken,
      expiresIn: accessTokenLifetimeSeconds,
      user: presentUser(user),
    },
    {
      "Cache-Control": "no-store",
      "Set-Cookie": cookieHeader(session.refreshToken),
    },
  );
}

export async function register({ body }, response) {
  const input = validateRegistration(body);
  const passwordHash = await hashPassword(input.password);
  const user = await userModel.create({
    email: input.email,
    displayName: input.displayName,
    passwordHash,
    role: "player",
  });
  await startSession(user, response, 201);
}

export async function login({ body }, response) {
  assertAllowedFields(body, new Set(["email", "password"]));
  const email = validateEmail(body.email);
  const password = validatePassword(body.password);
  const user = await userModel.findByEmail(email);
  const passwordMatches = await verifyPassword(password, user?.password_hash);

  if (!user || !passwordMatches) {
    throw new HttpError(401, "Credenciais inválidas.");
  }

  await startSession(user, response);
}

export async function refresh({ request }, response) {
  assertTrustedOrigin(request);
  const refreshToken = readRefreshCookie(request);
  if (!refreshToken) throw new HttpError(401, "Sessão inválida ou expirada.");

  const nextRefreshToken = createRefreshToken();
  const nextTokenHash = digestRefreshToken(nextRefreshToken);
  const user = await authModel.rotateRefreshSession({
    tokenHash: digestRefreshToken(refreshToken),
    nextTokenHash,
    expiresAt: new Date(Date.now() + refreshTokenLifetimeSeconds * 1000),
  });
  if (!user) throw new HttpError(401, "Sessão inválida ou expirada.");

  sendJson(
    response,
    200,
    {
      accessToken: createAccessToken(user),
      expiresIn: accessTokenLifetimeSeconds,
      user: presentUser(user),
    },
    {
      "Cache-Control": "no-store",
      "Set-Cookie": cookieHeader(nextRefreshToken),
    },
  );
}

export async function logout({ request }, response) {
  assertTrustedOrigin(request);
  const refreshToken = readRefreshCookie(request);
  if (refreshToken) await authModel.revokeRefreshSession(digestRefreshToken(refreshToken));

  sendJson(response, 204, null, { "Set-Cookie": cookieHeader("", { clear: true }) });
}
