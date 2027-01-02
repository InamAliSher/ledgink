// SPDX-License-Identifier: Apache-2.0
// Append-only entry rows: posted entries are immutable, so storage
// only ever inserts new sequence rows. A row that already exists with
// different content is a tamper signal, never an overwrite.
export interface EntryRow { seq: number; hash?: string | undefined; [key: string]: unknown }
export const entryRowKey = (bundleKey: string, seq: number) => `${bundleKey}:${seq}`;
/** Shared border for entry rows from a bundle or IndexedDB: a plain
 *  object with a positive safe-integer sequence. Anything else is
 *  corrupt and must be isolated, never crash or create a junk key. */
export function isValidEntryRow(value: unknown): value is EntryRow {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return false;
  const seq = (value as { seq?: unknown }).seq;
  return typeof seq === "number" && Number.isSafeInteger(seq) && seq > 0;
}
/** Valid rows only, first row wins on a duplicate sequence. */
export function validEntryRows(rows: unknown): EntryRow[] {
  if (!Array.isArray(rows)) return [];
  const seen = new Set<number>(); const out: EntryRow[] = [];
  for (const row of rows) {
    if (!isValidEntryRow(row) || seen.has(row.seq)) continue;
    seen.add(row.seq); out.push(row);
  }
  return out;
}
export function planEntryRowWrites(
  existing: ReadonlyMap<number, EntryRow>, incoming: readonly EntryRow[],
): { insert: EntryRow[]; conflicts: number[]; skipped: number } {
  const insert: EntryRow[] = []; const conflicts: number[] = []; let skipped = 0;
  const seen = new Set<number>();
  for (const row of incoming) {
    if (!isValidEntryRow(row) || seen.has(row.seq)) { skipped++; continue; }
    seen.add(row.seq);
    const prior = existing.get(row.seq);
    if (!prior) { insert.push(row); continue; }
    if (JSON.stringify(prior) === JSON.stringify(row)) { skipped++; continue; }
    conflicts.push(row.seq);
  }
  return { insert, conflicts, skipped };
}
/** Rebuild an entry list from rows, verifying contiguous sequence. */
export function entriesFromRows(rows: readonly unknown[]): { entries: EntryRow[]; gaps: number[] } {
  const entries = validEntryRows(rows).sort((a, b) => a.seq - b.seq);
  const gaps: number[] = [];
  entries.forEach((row, i) => { if (row.seq !== i + 1) gaps.push(i + 1); });
  return { entries, gaps };
}
