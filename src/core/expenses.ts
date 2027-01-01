// SPDX-License-Identifier: Apache-2.0
import { roleAccountLabel, type Account } from "./accounts";
import type { JournalLine } from "./journal";
export function expenseClaimLines(employee: string, description: string, amountMinor: bigint, account: string, makeId: () => string, accounts?: readonly Account[]): JournalLine[] {
  if (!employee.trim() || amountMinor <= 0n) throw new Error("Claim needs employee and positive amount");
  return [
    { id: makeId(), account, description: `Expense claim ${employee}: ${description}`, amountMinor },
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /reimbursement/i.test(a.name)), "liability", "2150 Employee reimbursements"), description: `Owed to ${employee}`, amountMinor: -amountMinor },
  ];
}
export function reimbursementLines(employee: string, amountMinor: bigint, makeId: () => string, accounts?: readonly Account[]): JournalLine[] {
  return [
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /reimbursement/i.test(a.name)), "liability", "2150 Employee reimbursements"), description: `Reimburse ${employee}`, amountMinor },
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /bank/i.test(a.name)), "cash", "1010 Bank — Main"), description: `Reimburse ${employee}`, amountMinor: -amountMinor },
  ];
}
