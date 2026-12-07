import { closeDatabase } from "../src/config/pgpConnection.js";
import * as userModel from "../src/models/userModel.js";
import { hashPassword } from "../src/utils/password.js";

const email = process.env.MASTER_EMAIL?.trim().toLowerCase();
const displayName = process.env.MASTER_DISPLAY_NAME?.trim();
const password = process.env.MASTER_PASSWORD;

try {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Defina MASTER_EMAIL com um endereço válido.");
  }
  if (!displayName || displayName.length > 100) {
    throw new Error("Defina MASTER_DISPLAY_NAME com até 100 caracteres.");
  }
  if (!password || password.length < 12 || Buffer.byteLength(password) > 1024) {
    throw new Error("MASTER_PASSWORD precisa conter de 12 a 1024 bytes.");
  }

  await userModel.create({
    email,
    displayName,
    passwordHash: await hashPassword(password),
    role: "master",
  });
  console.log(`Usuário Mestre criado: ${email}`);
} catch (error) {
  console.error("Não foi possível criar o usuário Mestre.", error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
