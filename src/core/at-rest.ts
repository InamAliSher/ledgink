// SPDX-License-Identifier: Apache-2.0
// Encryption-at-rest payload borders. Locking must remove every
// plain-text copy of the books (localStorage state keys and the
// IndexedDB bundle/entry rows), and unlocking must only ever write
// back keys this app owns, with string values, within sane bounds.
// A corrupt or crafted payload never overwrites preferences, the
// locked copy itself, or arbitrary storage keys.
export const AT_REST_KEY = "ledgink.atRest";
const KEEP_PLAIN = new Set(["ledgink.prefs", "ledgink.theme", AT_REST_KEY]);
const PLAIN_PREFIXES = ["employees.", "leave.", "paymentLink."];
export function isLockableKey(key: string): boolean {
  if (KEEP_PLAIN.has(key)) return false;
  if (key.startsWith("ledgink.")) return true;
  return PLAIN_PREFIXES.some((prefix) => key.startsWith(prefix));
}
export interface LockedPayload {
  v: 2;
  local: Record<string, string>;
  idbBundles: Record<string, string>;
  idbEntries: Record<string, unknown>;
}
const MAX_KEYS = 5_000;
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
export const isDangerousKey = (key: string) => DANGEROUS_KEYS.has(key);
const MAX_VALUE = 32_000_000;
/** Whole-payload pre-parse cap, far above a normal locked books copy. */
export const MAX_LOCKED_PAYLOAD_CHARS = 128_000_000;
const rec = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v)
    ? v as Record<string, unknown> : null;
function stringRecord(v: unknown, keyOk: (key: string) => boolean): Record<string, string> | null {
  const r = rec(v);
  if (!r) return null;
  const entries = Object.entries(r);
  if (entries.length > MAX_KEYS) return null;
  const out: Record<string, string> = Object.create(null);
  for (const [key, value] of entries) {
    if (isDangerousKey(key) || !keyOk(key) || typeof value !== "string" || value.length > MAX_VALUE) return null;
    out[key] = value;
  }
  return out;
}
const idbKeyOk = (key: string) =>
  !isDangerousKey(key) && key.length > 0 && key.length <= 300 && ![...key].some((ch) => { const c = ch.codePointAt(0)!; return c < 0x20 || c === 0x7f; });
/** Parse a decrypted locked payload. The legacy shape (a flat record
 *  of localStorage state keys) is still accepted, with the same key
 *  allowlist, so older locked copies remain unlockable. */
export function parseLockedPayload(text: string): LockedPayload | null {
  if (typeof text !== "string" || text.length > MAX_LOCKED_PAYLOAD_CHARS) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return null; }
  const root = rec(parsed);
  if (!root) return null;
  if (root.v !== 2) {
    const local = stringRecord(root, isLockableKey);
    return local && Object.keys(local).length
      ? { v: 2, local, idbBundles: {}, idbEntries: {} } : null;
  }
  const local = stringRecord(root.local, isLockableKey);
  const idbBundles = stringRecord(root.idbBundles ?? {}, idbKeyOk);
  const idbEntriesRaw = rec(root.idbEntries ?? {});
  if (!local || !idbBundles || !idbEntriesRaw) return null;
  const entryRows = Object.entries(idbEntriesRaw);
  if (entryRows.length > 200_000) return null;
  const idbEntries: Record<string, unknown> = Object.create(null);
  for (const [key, value] of entryRows) {
    if (!idbKeyOk(key) || !rec(value)) return null;
    idbEntries[key] = value;
  }
  if (!Object.keys(local).length && !Object.keys(idbBundles).length) return null;
  return { v: 2, local, idbBundles, idbEntries };
}
export const serializeLockedPayload = (payload: LockedPayload): string =>
  JSON.stringify(payload);
/** Collect lockable plain-text keys from a storage-like object. */
export function collectLockable(storage: {
  length: number; key: (i: number) => string | null;
  getItem: (key: string) => string | null;
}): Record<string, string> {
  const out: Record<string, string> = Object.create(null);
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key || isDangerousKey(key) || !isLockableKey(key)) continue;
    const value = storage.getItem(key);
    if (typeof value === "string") out[key] = value;
  }
  return out;
}
export const hasLockedBooks = (): boolean => {
  try { return localStorage.getItem(AT_REST_KEY) !== null; } catch { return false; }
};
