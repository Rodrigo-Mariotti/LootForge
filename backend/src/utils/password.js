import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const cost = 32768;
const blockSize = 8;
const parallelization = 1;
const keyLength = 64;
const maxMemory = 64 * 1024 * 1024;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, keyLength, {
    N: cost,
    r: blockSize,
    p: parallelization,
    maxmem: maxMemory,
  });

  return `scrypt$${cost}$${blockSize}$${parallelization}$${salt.toString("base64url")}$${derivedKey.toString("base64url")}`;
}

const dummyPasswordHash = hashPassword("not-a-real-lootforge-password");

export async function verifyPassword(password, encodedHash) {
  const fallbackHash = await dummyPasswordHash;
  let storedHash = typeof encodedHash === "string" ? encodedHash : fallbackHash;
  let [algorithm, n, r, p, saltValue, keyValue, extra] = storedHash.split("$");
  let validFormat =
    algorithm === "scrypt" &&
    Number(n) === cost &&
    Number(r) === blockSize &&
    Number(p) === parallelization &&
    !extra;

  if (validFormat) {
    const salt = Buffer.from(saltValue, "base64url");
    const expected = Buffer.from(keyValue, "base64url");
    validFormat = salt.length === 16 && expected.length === keyLength;
  }
  if (!validFormat) {
    storedHash = fallbackHash;
    [algorithm, n, r, p, saltValue, keyValue] = storedHash.split("$");
  }

  const salt = Buffer.from(saltValue, "base64url");
  const expected = Buffer.from(keyValue, "base64url");
  const actual = await scrypt(password, salt, keyLength, {
    N: cost,
    r: blockSize,
    p: parallelization,
    maxmem: maxMemory,
  });
  return validFormat && typeof encodedHash === "string" && timingSafeEqual(actual, expected);
}
