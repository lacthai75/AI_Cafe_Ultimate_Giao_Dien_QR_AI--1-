import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(scryptCallback);

/** scrypt + muối 16 bytes. Format: scrypt$<salt_base64>$<hash_base64> */
export async function hashPassword(password: string): Promise<string> {
  if (password.length < 6 || password.length > 128) throw new Error("Mật khẩu phải từ 6 đến 128 ký tự.");
  const salt = randomBytes(16);
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt$${salt.toString("base64")}$${derived.toString("base64")}`;
}
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    const [algorithm, salt, hash] = stored.split("$");
    if (algorithm !== "scrypt" || !salt || !hash) return false;
    const expected = Buffer.from(hash, "base64");
    const actual = (await scrypt(password, Buffer.from(salt, "base64"), expected.length)) as Buffer;
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch { return false; }
}
