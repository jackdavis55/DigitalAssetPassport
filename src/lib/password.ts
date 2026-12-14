import { scryptSync, timingSafeEqual } from "node:crypto";
export function hashPassword(password: string, salt: string) {
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
export function verifyPassword(password: string, hash: string) {
  const actual = Buffer.from(hashPassword(password, hash.split(":")[0]));
  const expected = Buffer.from(hash);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
