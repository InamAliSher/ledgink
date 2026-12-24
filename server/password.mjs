// SPDX-License-Identifier: Apache-2.0
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
// OWASP scrypt parameters: N=32768, r=8, p=1, 64-byte key, random salt.
const N = 32768, R = 8, P = 1, KEYLEN = 64;
export function hashPassword(password) {
  const salt = randomBytes(16);
  const key = scryptSync(password, salt, KEYLEN, { N, r: R, p: P, maxmem: 128 * 1024 * 1024 });
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}
export function verifyPassword(password, stored) {
  const parts = String(stored ?? "").split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, keyB64] = parts;
  const expected = Buffer.from(keyB64, "base64");
  const actual = scryptSync(password, Buffer.from(saltB64, "base64"), expected.length,
    { N: Number(n), r: Number(r), p: Number(p), maxmem: 128 * 1024 * 1024 });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
