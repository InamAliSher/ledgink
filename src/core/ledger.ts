// SPDX-License-Identifier: Apache-2.0
// Append-only posting engine. Pure TypeScript, zero React imports.
// A posted entry is immutable: corrections are reversal entries, never edits.
// Each entry carries a SHA-256 hash over its canonical form plus the
// previous entry's hash, so tampering breaks the chain visibly.
import { proofTotals } from "./money";
import { validateLines, type JournalLine } from "./journal";

export type EntryStatus = "draft" | "queued" | "posted";

export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  dataUrl: string;
  hash?: string | undefined;
}
export const MAX_ATTACHMENT_BYTES = 1_500_000;

export interface PostedEntry {
  seq: number;
  id: string;
  idempotencyKey: string;
  postedAt: string;
  date: string; // journal date YYYY-MM-DD, accounting date not post time
  currency: string;
  lines: readonly JournalLine[];
  reversesSeq: number | null;
  attachments: Attachment[];
  prevHash: string;
  hash: string;
}

export const GENESIS_HASH = "0".repeat(64);

export function postingProblems(lines: readonly JournalLine[]): string[] {
  const problems: string[] = [];
  const real = lines.filter((l) => l.account.trim() || l.amountMinor !== 0n);
  if (real.length < 2) problems.push("A journal needs at least two lines");
  for (const issue of validateLines(real)) problems.push(issue.message);
  const totals = proofTotals(real);
  if (!totals.balanced) problems.push("Journal is unbalanced");
  if (totals.debit === 0n) problems.push("Journal total is zero");
  return [...new Set(problems)];
}

/** Canonical form: stable key order, bigint as string. Hash input only. */
function canonicalEntry(input: {
  id: string; date: string; currency: string; lines: readonly JournalLine[];
  reversesSeq: number | null; attachments?: Attachment[]; prevHash: string;
}): string {
  return JSON.stringify({
    v: 1,
    id: input.id,
    date: input.date,
    currency: input.currency,
    reversesSeq: input.reversesSeq,
    attachments: (input.attachments ?? []).map((a) => ({ id: a.id, name: a.name, size: a.size, hash: a.hash ?? null })),
    prevHash: input.prevHash,
    lines: input.lines.map((l) => ({
      ...(l.project ? { project: l.project } : {}),
      ...(l.accountId ? { accountId: l.accountId } : {}),
      ...(l.foreignMinor !== undefined ? { foreignMinor: l.foreignMinor.toString() } : {}),
      ...(l.fxRate ? { fxRate: l.fxRate } : {}),
      account: l.account,
      description: l.description,
      amountMinor: l.amountMinor.toString(),
      taxCode: l.taxCode ?? null,
      isTaxLine: l.isTaxLine ?? false,
    })),
  });
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Backdating into an open period is allowed but never silent. */
export function backdateWarning(entries: readonly PostedEntry[], date: string): string | null {
  const latest = entries.reduce((max, e) => (e.date > max ? e.date : max), "");
  return latest && date < latest
    ? `Backdated: latest posted entry is ${latest}, this journal is ${date}`
    : null;
}

export async function postEntry(
  existing: readonly PostedEntry[],
  input: {
    id: string;
    idempotencyKey: string;
    date: string;
    lockDate?: string | null;
    attachments?: Attachment[];
    currency: string;
    lines: readonly JournalLine[];
    reversesSeq?: number | null;
    postedAt?: string;
  },
): Promise<{ entry: PostedEntry; duplicate: boolean }> {
  const already = existing.find((e) => e.idempotencyKey === input.idempotencyKey);
  if (already) return { entry: already, duplicate: true };

  const lines = input.lines
    .filter((l) => l.account.trim() || l.amountMinor !== 0n)
    .map((l) => Object.freeze({ ...l, accountId: l.accountId ?? l.account.trim().split(" ")[0] }));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("Journal date is required");
  if (input.lockDate && input.date <= input.lockDate) {
    throw new Error(`Period locked to ${input.lockDate}. Journals on or before that date cannot post.`);
  }
  const problems = postingProblems(lines);
  if (problems.length) throw new Error(problems.join("; "));

  const prevHash = existing[existing.length - 1]?.hash ?? GENESIS_HASH;
  const reversesSeq = input.reversesSeq ?? null;
  const hash = await sha256Hex(canonicalEntry({
    id: input.id, date: input.date, currency: input.currency, lines, reversesSeq,
    attachments: input.attachments ?? [], prevHash,
  }));
  const entry: PostedEntry = Object.freeze({
    seq: existing.length + 1,
    id: input.id,
    idempotencyKey: input.idempotencyKey,
    postedAt: input.postedAt ?? new Date().toISOString(),
    date: input.date,
    currency: input.currency,
    lines: Object.freeze(lines),
    reversesSeq,
    attachments: Object.freeze((input.attachments ?? []).map((a) => Object.freeze({ ...a }))) as Attachment[],
    prevHash,
    hash,
  });
  return { entry, duplicate: false };
}

/** Reversal draft lines: every amount negated, accounts untouched. */
export function reversalLines(entry: PostedEntry, newId: () => string): JournalLine[] {
  return entry.lines.map((l) => ({
    id: newId(),
    account: l.account,
    description: `Reversal of #${entry.seq}${l.description ? `: ${l.description}` : ""}`,
    amountMinor: -l.amountMinor,
    taxCode: l.taxCode,
    isTaxLine: l.isTaxLine,
    project: l.project,
    accountId: l.accountId,
    foreignMinor: l.foreignMinor === undefined ? undefined : -l.foreignMinor,
    fxRate: l.fxRate,
  }));
}

export async function verifyChain(entries: readonly PostedEntry[]): Promise<{
  ok: boolean; brokenAtSeq: number | null;
}> {
  let prevHash = GENESIS_HASH;
  for (const [index, entry] of entries.entries()) {
    if (entry.seq !== index + 1) return { ok: false, brokenAtSeq: entry.seq };
    if (entry.prevHash !== prevHash) return { ok: false, brokenAtSeq: entry.seq };
    const hash = await sha256Hex(canonicalEntry({
      id: entry.id, date: entry.date, currency: entry.currency, lines: entry.lines,
      attachments: entry.attachments ?? [],
      reversesSeq: entry.reversesSeq, prevHash: entry.prevHash,
    }));
    if (hash !== entry.hash) return { ok: false, brokenAtSeq: entry.seq };
    prevHash = entry.hash;
  }
  return { ok: true, brokenAtSeq: null };
}

/** Net effect per account across posted entries; reversal cancels original. */
export function accountBalances(entries: readonly PostedEntry[]): Map<string, bigint> {
  const balances = new Map<string, bigint>();
  for (const entry of entries) {
    for (const line of entry.lines) {
      balances.set(line.account, (balances.get(line.account) ?? 0n) + line.amountMinor);
    }
  }
  return balances;
}
