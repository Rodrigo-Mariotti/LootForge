import assert from "node:assert/strict";
import { test } from "node:test";

process.env.JWT_ACCESS_SECRET ??= "unit-test-secret-with-at-least-32-bytes";

const { createAccessToken, verifyAccessToken } = await import("../src/utils/accessToken.js");
const { hashPassword, verifyPassword } = await import("../src/utils/password.js");

test("creates verifiable short-lived JWTs with minimal identity claims", () => {
  const token = createAccessToken({
    id: "4c3a4400-d5f8-4a80-8c3d-290fe5c42eaa",
    role: "player",
  });

  assert.deepEqual(verifyAccessToken(token), {
    id: "4c3a4400-d5f8-4a80-8c3d-290fe5c42eaa",
    role: "player",
  });
  const [header, payload, signature] = token.split(".");
  const changedSignature = `${signature[0] === "A" ? "B" : "A"}${signature.slice(1)}`;
  assert.equal(verifyAccessToken(`${header}.${payload}.${changedSignature}`), null);
});

test("hashes passwords and rejects mismatches", async () => {
  const password = "correct-horse-battery-that-is-longer-than-72-bytes-and-is-still-accepted";
  const hash = await hashPassword(password);

  assert.match(hash, /^scrypt\$32768\$8\$1\$/);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword("incorrect-password", hash), false);
});

test("uses the dummy password hash for unknown accounts", async () => {
  assert.equal(await verifyPassword("candidate-password", undefined), false);
});
