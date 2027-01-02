// SPDX-License-Identifier: Apache-2.0
import type { PostedEntry } from "./ledger";
export interface Budget { id: string; account: string; month: string; amountMinor: bigint }
export interface BudgetRow extends Budget { actualMinor: bigint; varianceMinor: bigint }
/** A budget month is a real YYYY-MM and the amount a positive magnitude. */
export function isValidBudget(b: Budget): boolean {
  const match = /^(\d{4})-(\d{2})$/.exec(b.month);
  return Boolean(b.account.trim() && match
    && Number(match[1]) >= 1 && Number(match[2]) >= 1 && Number(match[2]) <= 12
    && b.amountMinor > 0n);
}
export function budgetRows(budgets: Budget[], entries: PostedEntry[]): BudgetRow[] {
  // Invalid restored rows still render (so they can be removed);
  // the add border refuses to create new ones via isValidBudget.
  return budgets.map((b) => {
    let actual = 0n;
    for (const e of entries) {
      if (!e.date.startsWith(b.month)) continue;
      for (const l of e.lines) if (l.account === b.account) actual += l.amountMinor;
    }
    return { ...b, actualMinor: actual, varianceMinor: b.amountMinor - actual };
  });
}
