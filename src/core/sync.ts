// SPDX-License-Identifier: Apache-2.0
// Both sync paths: encrypted file first, self-hosted relay optional.
// Relay and file carry ciphertext only; passphrase never leaves device.
export interface SyncCommand { id: string; device: string; clock: number; kind: string; payload: string; company?: string | undefined; parentHash?: string | undefined; headHash?: string | undefined }
/** Schema gate before classification: malformed commands are money-unsafe by default. */
export function validCommand(c: unknown): c is SyncCommand {
  if (!c || typeof c !== "object") return false;
  const r = c as Record<string, unknown>;
  return typeof r.id === "string" && r.id.length > 0 && typeof r.kind === "string"
    && typeof r.payload === "string" && typeof r.clock === "number" && Number.isFinite(r.clock);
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

async function keyFor(passphrase: string, salt: Uint8Array) {
  const material = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 310000, hash: "SHA-256" },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function encryptSyncText(text: string, passphrase: string): Promise<SyncEnvelope> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(passphrase, salt);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource }, key,
    new TextEncoder().encode(text));
  return { v: 1, salt: b64(salt), iv: b64(iv), cipher: b64(new Uint8Array(cipher)) };
}

export async function decryptSyncText(envelope: SyncEnvelope, passphrase: string): Promise<string> {
  if (envelope.v !== 1 || !envelope.salt || !envelope.iv || !envelope.cipher) {
    throw new Error("That file is not a Ledgink encrypted sync file");
  }
  const key = await keyFor(passphrase, unb64(envelope.salt));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(envelope.iv) as BufferSource }, key,
    unb64(envelope.cipher) as BufferSource);
  return new TextDecoder().decode(plain);
}

export const encryptSyncLog = (commands: SyncCommand[], passphrase: string) =>
  encryptSyncText(JSON.stringify(commands), passphrase);
export async function decryptSyncLog(envelope: SyncEnvelope, passphrase: string): Promise<SyncCommand[]> {
  return JSON.parse(await decryptSyncText(envelope, passphrase)) as SyncCommand[];
}

// Union merge by id. Same id, different payload = conflict, never
// silent winner: both kept flagged for needs-attention.
export function mergeSyncLogs(a: SyncCommand[], b: SyncCommand[]) {
  const byId = new Map<string, SyncCommand>();
  const conflicts: SyncCommand[] = [];
  for (const command of [...a, ...b]) {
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
  const byId = new Map(local.map((c) => [c.id, c]));
  const seenIncoming = new Map<string, SyncCommand>();
  return incoming.map((command) => {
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
  const byId = new Map(local.map((c) => [c.id, c]));
  const applied: string[] = [];
  const refused: string[] = [];
  for (const review of reviews) {
    if (!acceptedIds.has(review.command.id)) continue;
    const existing = byId.get(review.command.id);
    const moneyConflict = existing && existing.payload !== review.command.payload
      && (isMoneyCommand(review.command) || isMoneyCommand(existing));
    if (!review.canAccept || moneyConflict) { refused.push(review.command.id); continue; }
    byId.set(review.command.id, review.command);
    applied.push(review.command.id);
  }
  const merged = [...byId.values()].sort(
    (x, y) => x.clock - y.clock || x.device.localeCompare(y.device));
  return { merged, applied, refused };
}
export function parseCommandLog(text: string): SyncCommand[] {
  const raw = JSON.parse(text) as unknown;
  if (!Array.isArray(raw)) throw new Error("Command log must be a JSON array");
  return raw.map((row, i) => {
    const c = row as Record<string, unknown>;
    if (typeof c.id !== "string" || typeof c.kind !== "string" || typeof c.payload !== "string") {
      throw new Error(`Command ${i + 1} needs id, kind and payload`);
    }
    return {
      id: c.id, device: typeof c.device === "string" ? c.device : "unknown",
      clock: typeof c.clock === "number" ? c.clock : i, kind: c.kind, payload: c.payload,
      company: typeof c.company === "string" ? c.company : undefined,
      parentHash: typeof c.parentHash === "string" ? c.parentHash : undefined,
      headHash: typeof c.headHash === "string" ? c.headHash : undefined,
    };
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
  if (!["post", "journal", "entry"].includes(command.kind.toLowerCase())) return null;
  let raw: unknown;
  try { raw = JSON.parse(command.payload); } catch { return null; }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const body = raw as Record<string, unknown>;
  if (typeof body.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) return null;
  if (typeof body.currency !== "string" || !/^[A-Z]{3}$/.test(body.currency)) return null;
  if (!Array.isArray(body.lines) || body.lines.length < 2) return null;
  const lines: CommandEntryDraft["lines"] = [];
  let total = 0n;
  for (const line of body.lines) {
    if (!line || typeof line !== "object") return null;
    const l = line as Record<string, unknown>;
    if (typeof l.account !== "string" || !l.account) return null;
    let amount: bigint;
    try { amount = BigInt(String(l.amountMinor)); } catch { return null; }
    if (String(l.amountMinor) !== amount.toString()) return null;
    total += amount;
    lines.push({ account: l.account, description: typeof l.description === "string" ? l.description : "", amountMinor: amount });
  }
  return total === 0n ? { date: body.date, currency: body.currency, lines } : null;
}
