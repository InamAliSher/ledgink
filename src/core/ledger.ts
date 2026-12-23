// Append-only posting engine. Pure TypeScript, zero React imports.
// A posted entry is immutable: corrections are reversal entries, never edits.
// Each entry carries a SHA-256 hash over its canonical form plus the
// previous entry's hash, so tampering breaks the chain visibly.
import { proofTotals } from "./money";
import { validateLines, type JournalLine } from "./journal";

export type EntryStatus = "draft" | "queued" | "posted";

export interface PostedEntry {
  seq: number;
  id: string;
  idempotencyKey: string;
  postedAt: string;
  currency: string;
  lines: readonly JournalLine[];
  reversesSeq: number | null;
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
export function canonicalEntry(input: {
  id: string; currency: string; lines: readonly JournalLine[];
  reversesSeq: number | null; prevHash: string;
}): string {
  return JSON.stringify({
    v: 1,
    id: input.id,
    currency: input.currency,
    reversesSeq: input.reversesSeq,
    prevHash: input.prevHash,
    lines: input.lines.map((l) => ({
      account: l.account,
      description: l.description,
      amountMinor: l.amountMinor.toString(),
      taxCode: l.taxCode ?? null,
    })),
  });
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function postEntry(
  existing: readonly PostedEntry[],
  input: {
    id: string;
    idempotencyKey: string;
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
    .map((l) => Object.freeze({ ...l }));
  const problems = postingProblems(lines);
  if (problems.length) throw new Error(problems.join("; "));

  const prevHash = existing[existing.length - 1]?.hash ?? GENESIS_HASH;
  const reversesSeq = input.reversesSeq ?? null;
  const hash = await sha256Hex(canonicalEntry({
    id: input.id, currency: input.currency, lines, reversesSeq, prevHash,
  }));
  const entry: PostedEntry = Object.freeze({
    seq: existing.length + 1,
    id: input.id,
    idempotencyKey: input.idempotencyKey,
    postedAt: input.postedAt ?? new Date().toISOString(),
    currency: input.currency,
    lines: Object.freeze(lines),
    reversesSeq,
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
  }));
}

export async function verifyChain(entries: readonly PostedEntry[]): Promise<{
  ok: boolean; brokenAtSeq: number | null;
}> {
  let prevHash = GENESIS_HASH;
  for (const entry of entries) {
    if (entry.prevHash !== prevHash) return { ok: false, brokenAtSeq: entry.seq };
    const hash = await sha256Hex(canonicalEntry({
      id: entry.id, currency: entry.currency, lines: entry.lines,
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
