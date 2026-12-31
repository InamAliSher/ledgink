// SPDX-License-Identifier: Apache-2.0
import { csvCell } from "./csv";
import type { JournalLine } from "./journal";
// Reports from posted entries only. Account role comes from the chart;
// unknown accounts fall back to the leading code digit convention.
import { accountBalances, type PostedEntry } from "./ledger";
import type { Account } from "./accounts";

export type Role = "asset" | "liability" | "equity" | "income" | "expense";

export function roleOf(accountLabel: string, chart: readonly Account[]): Role {
  const code = accountLabel.split(" ")[0] ?? "";
  const found = chart.find((a) => a.code === code);
  if (found) {
    const map: Record<string, Role> = {
      cash: "asset", ar_control: "asset", inventory: "asset", fixed_asset: "asset",
      ap_control: "liability", liability: "liability", tax_payable: "liability",
      equity: "equity", retained_earnings: "equity",
      revenue: "income", expense: "expense",
    };
    if (map[found.role]) return map[found.role]!;
  }
  switch (code[0]) {
    case "1": return "asset";
    case "2": return "liability";
    case "3": return "equity";
    case "4": return "income";
    default: return "expense";
  }
}

export interface ReportLine { account: string; amount: bigint }
export interface ProfitLoss {
  income: ReportLine[]; expenses: ReportLine[];
  totalIncome: bigint; totalExpenses: bigint; netProfit: bigint;
}
export interface BalanceSheet {
  assets: ReportLine[]; liabilities: ReportLine[]; equity: ReportLine[];
  totalAssets: bigint; totalLiabilities: bigint; totalEquity: bigint;
  retainedEarnings: bigint; balances: boolean;
}

const sorted = (lines: ReportLine[]) => lines.sort((a, b) => a.account.localeCompare(b.account));

export function profitLoss(
  allEntries: readonly PostedEntry[], chart: readonly Account[], from = "", to = "",
): ProfitLoss {
  const entries = allEntries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const income: ReportLine[] = [];
  const expenses: ReportLine[] = [];
  for (const [account, balance] of accountBalances(entries)) {
    const role = roleOf(account, chart);
    if (role === "income") income.push({ account, amount: -balance });
    if (role === "expense") expenses.push({ account, amount: balance });
  }
  const totalIncome = income.reduce((n, l) => n + l.amount, 0n);
  const totalExpenses = expenses.reduce((n, l) => n + l.amount, 0n);
  return {
    income: sorted(income), expenses: sorted(expenses),
    totalIncome, totalExpenses, netProfit: totalIncome - totalExpenses,
  };
}

export function balanceSheet(
  allEntries: readonly PostedEntry[], chart: readonly Account[], asAt = "",
): BalanceSheet {
  const entries = asAt ? allEntries.filter((e) => e.date <= asAt) : allEntries;
  const assets: ReportLine[] = [];
  const liabilities: ReportLine[] = [];
  const equity: ReportLine[] = [];
  for (const [account, balance] of accountBalances(entries)) {
    const role = roleOf(account, chart);
    if (role === "asset") assets.push({ account, amount: balance });
    if (role === "liability") liabilities.push({ account, amount: -balance });
    if (role === "equity") equity.push({ account, amount: -balance });
  }
  const totalAssets = assets.reduce((n, l) => n + l.amount, 0n);
  const totalLiabilities = liabilities.reduce((n, l) => n + l.amount, 0n);
  const totalEquity = equity.reduce((n, l) => n + l.amount, 0n);
  const retainedEarnings = profitLoss(entries, chart).netProfit;
  return {
    assets: sorted(assets), liabilities: sorted(liabilities), equity: sorted(equity),
    totalAssets, totalLiabilities, totalEquity, retainedEarnings,
    balances: totalAssets === totalLiabilities + totalEquity + retainedEarnings,
  };
}

export interface LedgerRow {
  seq: number; date: string; description: string;
  debit: bigint; credit: bigint; running: bigint;
}

export function accountLedger(entries: readonly PostedEntry[], account: string): LedgerRow[] {
  const rows: LedgerRow[] = [];
  let running = 0n;
  for (const entry of entries) {
    for (const line of entry.lines) {
      if (line.account !== account) continue;
      running += line.amountMinor;
      rows.push({
        seq: entry.seq, date: entry.date, description: line.description,
        debit: line.amountMinor > 0n ? line.amountMinor : 0n,
        credit: line.amountMinor < 0n ? -line.amountMinor : 0n,
        running,
      });
    }
  }
  return rows;
}

import { docBalance, type Document } from "./documents";
import type { CountryPack } from "./tax";

export interface Aging { current: bigint; d30: bigint; d60: bigint; d90plus: bigint }

export function agedReceivables(
  docs: readonly Document[], pack: CountryPack, today: string,
): Aging {
  return aged(docs, pack, today, "invoice");
}

export function agedPayables(
  docs: readonly Document[], pack: CountryPack, today: string,
): Aging {
  return aged(docs, pack, today, "bill");
}

function aged(
  docs: readonly Document[], pack: CountryPack, today: string, kind: "invoice" | "bill",
): Aging {
  const aging: Aging = { current: 0n, d30: 0n, d60: 0n, d90plus: 0n };
  const todayMs = Date.parse(today);
  for (const doc of docs) {
    if (doc.kind !== kind || doc.status === "draft") continue;
    const balance = docBalance(doc, pack);
    if (balance <= 0n) continue;
    const days = Math.floor((todayMs - Date.parse(doc.dueDate)) / 86400000);
    if (days <= 0) aging.current += balance;
    else if (days <= 30) aging.d30 += balance;
    else if (days <= 60) aging.d60 += balance;
    else aging.d90plus += balance;
  }
  return aging;
}

export interface TaxSummaryRow { code: string; net: bigint; tax: bigint }

export function taxSummary(entries: readonly PostedEntry[]): TaxSummaryRow[] {
  const byCode = new Map<string, TaxSummaryRow>();
  for (const entry of entries) {
    for (const line of entry.lines) {
      if (!line.taxCode || line.isTaxLine) continue;
      const row = byCode.get(line.taxCode) ?? { code: line.taxCode, net: 0n, tax: 0n };
      row.net += line.amountMinor < 0n ? -line.amountMinor : line.amountMinor;
      byCode.set(line.taxCode, row);
    }
    for (const line of entry.lines) {
      if (!line.isTaxLine) continue;
      // Attribute tax line to the entry's first coded line.
      const coded = entry.lines.find((l) => l.taxCode && !l.isTaxLine);
      if (!coded?.taxCode) continue;
      const row = byCode.get(coded.taxCode) ?? { code: coded.taxCode, net: 0n, tax: 0n };
      row.tax += line.amountMinor < 0n ? -line.amountMinor : line.amountMinor;
      byCode.set(coded.taxCode, row);
    }
  }
  return [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code));
}

export function reportCsv(rows: readonly { account: string; amount: bigint }[], exponent: number): string {
  const fmt = (n: bigint) => {
    const sign = n < 0n ? "-" : "";
    const abs = (n < 0n ? -n : n).toString().padStart(exponent + 1, "0");
    return exponent === 0 ? sign + abs
      : `${sign}${abs.slice(0, -exponent)}.${abs.slice(-exponent)}`;
  };
  return ["Account,Amount", ...rows.map((r) => `${csvCell(r.account)},${fmt(r.amount)}`)].join("\n");
}

/** Closing journal: zero every income and expense balance into
 *  retained earnings. Balanced by construction. */
export function closingLines(
  entries: readonly PostedEntry[], chart: readonly Account[], newId: () => string,
): JournalLine[] {
  const balances = accountBalances(entries);
  const roleOf = (label: string) => {
    const code = label.split(" ")[0];
    return chart.find((a) => a.code === code)?.role ?? "";
  };
  const lines: JournalLine[] = [];
  let retained = 0n;
  for (const [account, balance] of balances) {
    const role = roleOf(account);
    if ((role === "revenue" || role === "expense") && balance !== 0n) {
      lines.push({
        id: newId(), account, description: "Year-end close",
        amountMinor: -balance,
      });
      retained += balance;
    }
  }
  if (!lines.length) return [];
  lines.push({
    id: newId(), account: "3100 Retained earnings",
    description: "Year-end close", amountMinor: retained,
  });
  return lines;
}

export function comparativeReport(current: Map<string, bigint>, prior: Map<string, bigint>) {
  const keys = new Set([...current.keys(), ...prior.keys()]);
  return [...keys].sort().map((account) => {
    const cur = current.get(account) ?? 0n;
    const prev = prior.get(account) ?? 0n;
    return { account, currentMinor: cur, priorMinor: prev, changeMinor: cur - prev };
  });
}
