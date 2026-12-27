// SPDX-License-Identifier: Apache-2.0
import type { BankLine } from "./bank";
import { docBalance, type Document } from "./documents";
import { accountBalances, type PostedEntry } from "./ledger";
import type { CountryPack } from "./tax";

export interface CloseCheck { label: string; ok: boolean; detail: string }
export function closeChecklist(
  entries: readonly PostedEntry[], documents: readonly Document[],
  bankLines: readonly BankLine[], pack: CountryPack, today: string,
): CloseCheck[] {
  const drafts = documents.filter((d) => d.status === "draft").length;
  const unmatched = bankLines.filter((l) => l.matchedEntrySeq === null).length;
  const overdue = documents.filter((d) => d.status !== "draft" && d.dueDate < today
    && docBalance(d, pack) > 0n).length;
  const balances = accountBalances(entries);
  const trialTotal = [...balances.values()].reduce((n, v) => n + v, 0n);
  const taxPayable = -(balances.get("2100 Tax payable") ?? 0n);
  return [
    { label: "Trial balance ties out", ok: trialTotal === 0n, detail: trialTotal === 0n ? "Debits equal credits" : "Out of balance" },
    { label: "Draft documents reviewed", ok: drafts === 0, detail: drafts ? `${drafts} drafts remain` : "No drafts" },
    { label: "Bank lines matched", ok: unmatched === 0, detail: unmatched ? `${unmatched} unmatched` : "All matched or none imported" },
    { label: "Overdue documents followed up", ok: overdue === 0, detail: overdue ? `${overdue} overdue` : "None overdue" },
    { label: "Tax payable reviewed", ok: taxPayable <= 0n, detail: taxPayable > 0n ? "Tax payable balance remains" : "No tax payable balance" },
  ];
}
export const closeReady = (checks: readonly CloseCheck[]) => checks.every((c) => c.ok);
