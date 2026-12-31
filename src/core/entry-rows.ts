// SPDX-License-Identifier: Apache-2.0
// Append-only entry rows: posted entries are immutable, so storage
// only ever inserts new sequence rows. A row that already exists with
// different content is a tamper signal, never an overwrite.
export interface EntryRow { seq: number; hash?: string | undefined; [key: string]: unknown }
export const entryRowKey = (bundleKey: string, seq: number) => `${bundleKey}:${seq}`;
export function planEntryRowWrites(
  existing: ReadonlyMap<number, EntryRow>, incoming: readonly EntryRow[],
): { insert: EntryRow[]; conflicts: number[]; skipped: number } {
  const insert: EntryRow[] = []; const conflicts: number[] = []; let skipped = 0;
  const seen = new Set<number>();
  for (const row of incoming) {
    if (typeof row.seq !== "number" || seen.has(row.seq)) { skipped++; continue; }
    seen.add(row.seq);
    const prior = existing.get(row.seq);
    if (!prior) { insert.push(row); continue; }
    if (JSON.stringify(prior) === JSON.stringify(row)) { skipped++; continue; }
    conflicts.push(row.seq);
  }
  return { insert, conflicts, skipped };
}
/** Rebuild an entry list from rows, verifying contiguous sequence. */
export function entriesFromRows(rows: readonly EntryRow[]): { entries: EntryRow[]; gaps: number[] } {
  const entries = [...rows].sort((a, b) => a.seq - b.seq);
  const gaps: number[] = [];
  entries.forEach((row, i) => { if (row.seq !== i + 1) gaps.push(i + 1); });
  return { entries, gaps };
}
