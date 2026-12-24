// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";
export interface Budget { id: string; account: string; month: string; amountMinor: bigint }
export interface BudgetRow extends Budget { actualMinor: bigint; varianceMinor: bigint }
export function budgetRows(budgets: Budget[], entries: PostedEntry[]): BudgetRow[] {
  return budgets.map((b) => {
    let actual = 0n;
    for (const e of entries) {
      if (!e.date.startsWith(b.month)) continue;
      for (const l of e.lines) if (l.account === b.account) actual += l.amountMinor;
    }
    return { ...b, actualMinor: actual, varianceMinor: b.amountMinor - actual };
  });
}
