// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";
import { compareNames } from "./collate";
export interface ProjectTotal { project: string; incomeMinor: bigint; expenseMinor: bigint; netMinor: bigint }
export function projectTotals(entries: PostedEntry[], locale?: string): ProjectTotal[] {
  const map = new Map<string, ProjectTotal>();
  for (const e of entries) for (const l of e.lines) {
    if (!l.project) continue;
    const row = map.get(l.project) ?? { project: l.project, incomeMinor: 0n, expenseMinor: 0n, netMinor: 0n };
    if (l.amountMinor < 0n) row.incomeMinor += -l.amountMinor; else row.expenseMinor += l.amountMinor;
    row.netMinor = row.incomeMinor - row.expenseMinor;
    map.set(l.project, row);
  }
  return [...map.values()].sort((a, b) => compareNames(locale)(a.project, b.project));
}
