// SPDX-License-Identifier: Apache-2.0
import type { BankLine } from "./bank";
import { docBalance, type Document } from "./documents";
import { accountBalances, type PostedEntry } from "./ledger";
import { taxAccountLabel, type CountryPack } from "./tax";
import { roleAccountLabel, type Account } from "./accounts";
import { inventoryValue, type InventoryItem } from "./inventory";
import { convertMinor } from "./fx";

export interface CloseCheck { label: string; ok: boolean; detail: string }
export function closeChecklist(
  entries: readonly PostedEntry[], documents: readonly Document[],
  bankLines: readonly BankLine[], pack: CountryPack, today: string,
  items: readonly InventoryItem[] = [], accounts?: readonly Account[],
): CloseCheck[] {
  const drafts = documents.filter((d) => d.status === "draft").length;
  const unmatched = bankLines.filter((l) => l.matchedEntrySeq === null).length;
  const overdue = documents.filter((d) => d.status !== "draft" && d.dueDate < today
    && docBalance(d, pack) > 0n).length;
  const balances = accountBalances(entries);
  const trialTotal = [...balances.values()].reduce((n, v) => n + v, 0n);
  const taxPayable = -(balances.get(taxAccountLabel(accounts, "tax_payable")) ?? 0n);
  const baseBalance = (d: Document) => d.rate && d.rate !== "1" ? convertMinor(docBalance(d, pack), d.rate) : docBalance(d, pack);
  const arSub = documents.filter((d) => d.kind === "invoice" && d.status !== "draft").reduce((n, d) => n + baseBalance(d), 0n);
  const apSub = documents.filter((d) => d.kind === "bill" && d.status !== "draft").reduce((n, d) => n + baseBalance(d), 0n);
  const arDiff = (balances.get(roleAccountLabel(accounts, "ar_control", "1100 Accounts receivable")) ?? 0n) - arSub;
  const apDiff = -(balances.get(roleAccountLabel(accounts, "ap_control", "2000 Accounts payable")) ?? 0n) - apSub;
  const invDiff = items.length ? (balances.get(roleAccountLabel(accounts, "inventory", "1200 Inventory")) ?? 0n) - inventoryValue(items) : 0n;
  const tieOk = arDiff === 0n && apDiff === 0n && invDiff === 0n;
  return [
    { label: "Trial balance ties out", ok: trialTotal === 0n, detail: trialTotal === 0n ? "Debits equal credits" : "Out of balance" },
    { label: "Draft documents reviewed", ok: drafts === 0, detail: drafts ? `${drafts} drafts remain` : "No drafts" },
    { label: "Bank lines matched", ok: unmatched === 0, detail: unmatched ? `${unmatched} unmatched` : "All matched or none imported" },
    { label: "Overdue documents followed up", ok: overdue === 0, detail: overdue ? `${overdue} overdue` : "None overdue" },
    { label: "Control accounts tie to subledgers", ok: tieOk, detail: tieOk ? "Receivables, payables and inventory agree" : `Differences AR ${arDiff} AP ${apDiff} inventory ${invDiff} minor units` },
    { label: "Tax payable reviewed", ok: taxPayable <= 0n, detail: taxPayable > 0n ? "Tax payable balance remains" : "No tax payable balance" },
  ];
}
export const closeReady = (checks: readonly CloseCheck[]) => checks.every((c) => c.ok);
