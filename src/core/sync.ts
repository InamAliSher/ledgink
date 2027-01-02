// SPDX-License-Identifier: Apache-2.0
// Both sync paths: encrypted file first, self-hosted relay optional.
// Relay and file carry ciphertext only; passphrase never leaves device.
export interface SyncCommand { id: string; device: string; clock: number; kind: string; payload: string; company?: string | undefined; parentHash?: string | undefined; headHash?: string | undefined }
export const MAX_SYNC_COMMANDS = 10_000;
/** Whole-log text cap, checked before JSON.parse ever runs. */
export const MAX_COMMAND_LOG_CHARS = 50_000_000;
export const MAX_COMMAND_PAYLOAD = 1_000_000;
const boundedText = (v: unknown, max: number): v is string =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max
  && ![...v].some((ch) => { const c = ch.codePointAt(0)!; return c < 0x20 || c === 0x7f; });
/** Schema gate before classification: malformed commands are money-unsafe by default. */
export function validCommand(c: unknown): c is SyncCommand {
  if (!c || typeof c !== "object" || Array.isArray(c)) return false;
  const r = c as Record<string, unknown>;
  return boundedText(r.id, 200) && boundedText(r.device, 200)
    && boundedText(r.kind, 100)
    && typeof r.payload === "string" && r.payload.length <= MAX_COMMAND_PAYLOAD
    && typeof r.clock === "number" && Number.isSafeInteger(r.clock) && r.clock >= 0
    && (r.company === undefined || boundedText(r.company, 120))
    && (r.parentHash === undefined || boundedText(r.parentHash, 200))
    && (r.headHash === undefined || boundedText(r.headHash, 200));
}
export interface SyncEnvelope { v: 1; salt: string; iv: string; cipher: string }

const b64 = (bytes: Uint8Array) => {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
};
const unb64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const B64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
/** Envelope border: only the exact v1 shape this app writes (16-byte
 *  salt, 12-byte IV, AES-GCM cipher with tag) is ever decrypted.
 *  Corrupt shapes refuse with the sync-file error, never a TypeError
 *  from deep inside atob or WebCrypto. */
export function validEnvelope(v: unknown): v is SyncEnvelope {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const e = v as Record<string, unknown>;
  if (e.v !== 1) return false;
  for (const [field, bytes] of [["salt", 16], ["iv", 12]] as const) {
    const text = e[field];
    if (typeof text !== "string" || !B64.test(text)) return false;
    try { if (unb64(text).length !== bytes) return false; } catch { return false; }
  }
  const cipher = e.cipher;
  if (typeof cipher !== "string" || cipher.length < 24
    || cipher.length > 64_000_000 || !B64.test(cipher)) return false;
  try { return unb64(cipher).length >= 17; } catch { return false; }
}

/** Whole-envelope text cap, checked before JSON.parse ever runs:
 *  the cipher cap plus salt/iv/JSON overhead. */
export const MAX_ENVELOPE_TEXT_CHARS = 65_000_000;
/** Parse an encrypted envelope from text (sync file, locked books).
 *  Oversize, corrupt or wrong-shape text returns null instead of
 *  throwing a raw SyntaxError at the caller. */
export function parseEnvelopeText(text: unknown): SyncEnvelope | null {
  if (typeof text !== "string" || text.length > MAX_ENVELOPE_TEXT_CHARS) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { return null; }
  return validEnvelope(parsed) ? parsed : null;
}

async function keyFor(passphrase: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 310000, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function encryptSyncText(text: string, passphrase: string): Promise<SyncEnvelope> {
  if (!passphrase) throw new Error("That file is not a Ledgink encrypted sync file");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(passphrase, salt);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource }, key,
    new TextEncoder().encode(text));
  return { v: 1, salt: b64(salt), iv: b64(iv), cipher: b64(new Uint8Array(cipher)) };
}

export async function decryptSyncText(envelope: SyncEnvelope, passphrase: string): Promise<string> {
  if (!passphrase || !validEnvelope(envelope)) {
    throw new Error("That file is not a Ledgink encrypted sync file");
  }
  const key = await keyFor(passphrase, unb64(envelope.salt));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(envelope.iv) as BufferSource }, key,
    unb64(envelope.cipher) as BufferSource);
  return new TextDecoder().decode(plain);
}

export const encryptSyncLog = (commands: SyncCommand[], passphrase: string) => {
  if (commands.length > MAX_SYNC_COMMANDS) throw new Error("Command log is too large");
  const text = JSON.stringify(commands);
  if (text.length > MAX_COMMAND_LOG_CHARS) throw new Error("Command log is too large");
  return encryptSyncText(text, passphrase);
};
export async function decryptSyncLog(envelope: SyncEnvelope, passphrase: string): Promise<SyncCommand[]> {
  return parseCommandLog(await decryptSyncText(envelope, passphrase));
}

// Union merge by id. Same id, different payload = conflict, never
// silent winner: both kept flagged for needs-attention.
export function mergeSyncLogs(a: SyncCommand[], b: SyncCommand[]) {
  if (a.length > MAX_SYNC_COMMANDS || b.length > MAX_SYNC_COMMANDS) throw new Error("Command log is too large");
  const byId = new Map<string, SyncCommand>();
  const conflicts: SyncCommand[] = [];
  for (const command of [...a, ...b].filter(validCommand)) {
    const existing = byId.get(command.id);
    if (!existing) byId.set(command.id, command);
    else if (existing.payload !== command.payload) conflicts.push(command);
  }
  const merged = [...byId.values()].sort(
    (x, y) => x.clock - y.clock || x.device.localeCompare(y.device));
  return { merged, conflicts };
}

// Per-command merge review. Money commands are never auto-merged:
// a conflicting money command can only be rejected or kept local,
// never accepted over the local version from the review list.
const MONEY_KINDS = new Set(["post", "pay", "payment", "transfer", "adjust", "journal", "entry", "delete-entry", "reverse", "void", "document", "invoice", "bill"]);
const MONEY_KEYS = new Set(["amountminor", "amount_minor", "amount", "total", "totalminor", "debit", "credit", "balance", "price", "rate"]);
function payloadHasMoneyKey(value: unknown, depth = 0): boolean {
  if (depth > 6 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some((v) => payloadHasMoneyKey(v, depth + 1));
  return Object.entries(value).some(([k, v]) =>
    MONEY_KEYS.has(k.toLowerCase()) || payloadHasMoneyKey(v, depth + 1));
}
export function isMoneyCommand(command: SyncCommand): boolean {
  if (!validCommand(command)) return true;
  if (MONEY_KINDS.has(command.kind.toLowerCase())) return true;
  try { return payloadHasMoneyKey(JSON.parse(command.payload)); }
  catch { return /amountMinor|amount_minor|"amount"|"total"/.test(command.payload); }
}
type CommandReviewStatus = "new" | "duplicate" | "conflict" | "money-conflict";
export interface CommandReview { command: SyncCommand; status: CommandReviewStatus; canAccept: boolean }
export function reviewCommands(local: SyncCommand[], incoming: SyncCommand[]): CommandReview[] {
  if (local.length > MAX_SYNC_COMMANDS || incoming.length > MAX_SYNC_COMMANDS) throw new Error("Command log is too large");
  const byId = new Map(local.filter(validCommand).map((c) => [c.id, c]));
  const seenIncoming = new Map<string, SyncCommand>();
  return incoming.map((command) => {
    if (!validCommand(command)) {
      return { command, status: "money-conflict" as const, canAccept: false };
    }
    const prior = seenIncoming.get(command.id);
    if (prior && (prior.payload !== command.payload || prior.kind !== command.kind)) {
      return { command, status: "money-conflict" as const, canAccept: false };
    }
    if (prior) return { command, status: "duplicate" as const, canAccept: false };
    seenIncoming.set(command.id, command);
    const existing = byId.get(command.id);
    if (!existing) return { command, status: "new" as const, canAccept: true };
    if (existing.payload === command.payload && existing.kind === command.kind) {
      return { command, status: "duplicate" as const, canAccept: false };
    }
    const money = isMoneyCommand(command) || isMoneyCommand(existing);
    return money
      ? { command, status: "money-conflict" as const, canAccept: false }
      : { command, status: "conflict" as const, canAccept: true };
  });
}
/** Apply explicit per-command decisions. Only reviews the user
 *  accepted AND that canAccept allows are merged; money conflicts
 *  are refused here too, so no caller can auto-merge them. */
export function applyCommandDecisions(
  local: SyncCommand[], reviews: CommandReview[], acceptedIds: ReadonlySet<string>,
): { merged: SyncCommand[]; applied: string[]; refused: string[] } {
  if (local.length > MAX_SYNC_COMMANDS || reviews.length > MAX_SYNC_COMMANDS) throw new Error("Command log is too large");
  const byId = new Map(local.filter(validCommand).map((c) => [c.id, c]));
  const applied: string[] = [];
  const refused: string[] = [];
  for (const review of reviews) {
    if (!acceptedIds.has(review.command.id)) continue;
    const existing = byId.get(review.command.id);
    const moneyConflict = existing && existing.payload !== review.command.payload
      && (isMoneyCommand(review.command) || isMoneyCommand(existing));
    if (!validCommand(review.command) || !review.canAccept || moneyConflict) { refused.push(review.command.id); continue; }
    byId.set(review.command.id, review.command);
    applied.push(review.command.id);
  }
  const merged = [...byId.values()].sort(
    (x, y) => x.clock - y.clock || x.device.localeCompare(y.device));
  return { merged, applied, refused };
}
export function parseCommandLog(text: string): SyncCommand[] {
  if (typeof text !== "string" || text.length > MAX_COMMAND_LOG_CHARS) {
    throw new Error("Command log is too large");
  }
  const raw = JSON.parse(text) as unknown;
  if (!Array.isArray(raw)) throw new Error("Command log must be a JSON array");
  if (raw.length > MAX_SYNC_COMMANDS) throw new Error("Command log is too large");
  return raw.map((row, i) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      throw new Error(`Command ${i + 1} needs id, kind and payload`);
    }
    const c = row as Record<string, unknown>;
    const command: SyncCommand = {
      id: c.id as string,
      device: c.device === undefined ? "unknown" : c.device as string,
      clock: c.clock === undefined ? i : c.clock as number,
      kind: c.kind as string, payload: c.payload as string,
      company: c.company as string | undefined,
      parentHash: c.parentHash as string | undefined,
      headHash: c.headHash as string | undefined,
    };
    if (!validCommand(command)) {
      throw new Error(`Command ${i + 1} needs id, kind and payload`);
    }
    return command;
  });
}

export interface CommandEntryDraft {
  date: string; currency: string;
  lines: { account: string; description: string; amountMinor: bigint }[];
}
/** A post/journal command carries an entry draft in its payload.
 *  Anything else (note, malformed, unbalanced) returns null and is
 *  never posted. Amounts must be integer minor units as strings. */
export function parseCommandEntry(command: SyncCommand): CommandEntryDraft | null {
  if (!validCommand(command)) return null;
  if (!["post", "journal", "entry"].includes(command.kind.toLowerCase())) return null;
  let raw: unknown;
  try { raw = JSON.parse(command.payload); } catch { return null; }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const body = raw as Record<string, unknown>;
  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) return null;
  const [year, month, day] = body.date.split("-").map(Number);
  const probe = new Date(Date.UTC(2000, month! - 1, day));
  probe.setUTCFullYear(year!);
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month! - 1
    || probe.getUTCDate() !== day) return null;
  if (typeof body.currency !== "string" || !/^[A-Z]{3}$/.test(body.currency)) return null;
  if (!Array.isArray(body.lines) || body.lines.length < 2 || body.lines.length > 500) return null;
  const lines: CommandEntryDraft["lines"] = [];
  let total = 0n;
  for (const line of body.lines) {
    if (!line || typeof line !== "object") return null;
    const l = line as Record<string, unknown>;
    if (!boundedText(l.account, 200)) return null;
    if (typeof l.description !== "undefined"
      && (typeof l.description !== "string" || l.description.length > 1000)) return null;
    if (typeof l.amountMinor !== "string" || !/^-?\d+$/.test(l.amountMinor)) return null;
    const amount = BigInt(l.amountMinor);
    if (amount === 0n || l.amountMinor !== amount.toString()) return null;
    total += amount;
    lines.push({ account: l.account, description: typeof l.description === "string" ? l.description : "", amountMinor: amount });
  }
  const hasDebit = lines.some((l) => l.amountMinor > 0n);
  const hasCredit = lines.some((l) => l.amountMinor < 0n);
  return total === 0n && hasDebit && hasCredit
    ? { date: body.date, currency: body.currency, lines } : null;
}
