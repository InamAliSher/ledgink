// SPDX-License-Identifier: Apache-2.0
export function duplicateCheck(ids: string[]) {
  const seen = new Set<string>(); const dup: string[] = [];
  for (const id of ids) { if (seen.has(id)) dup.push(id); seen.add(id); }
  return dup;
}
export function periodGuard(date: string, lockDate: string) {
  return { allowed: date > lockDate, reason: date > lockDate ? "open" : "locked period" };
}
export function reportTotals(rows: { amountMinor: bigint }[]) {
  return rows.reduce((sum, row) => sum + row.amountMinor, 0n);
}
