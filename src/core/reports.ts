// SPDX-License-Identifier: Apache-2.0
import { csvDecimalSeparatorForLocale, csvRaw, serializeCsv } from "./csv";
import type { JournalLine } from "./journal";
// Reports from posted entries only. Account role comes from the chart;
// unknown accounts fall back to the leading code digit convention.
import { accountBalances, type PostedEntry } from "./ledger";
import { roleAccountLabel, type Account } from "./accounts";
import { compareNames } from "./collate";

export type Role = "asset" | "liability" | "equity" | "income" | "expense";

export function roleOf(accountLabel: string, chart: readonly Account[]): Role {
  const code = accountLabel.split(" ")[0] ?? "";
  const found = chart.find((a) => a.code === code);
  if (found) {
    const map: Record<string, Role> = {
      cash: "asset", ar_control: "asset", inventory: "asset", fixed_asset: "asset",
      ap_control: "liability", liability: "liability", tax_payable: "liability",
      tax_receivable: "asset", withholding_tax_payable: "liability", withholding_tax_receivable: "asset",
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

const sorted = (lines: ReportLine[], locale?: string) => lines.sort((a, b) => compareNames(locale)(a.account, b.account));

export function profitLoss(
  allEntries: readonly PostedEntry[], chart: readonly Account[], from = "", to = "", locale?: string,
): ProfitLoss {
  const entries = allEntries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to) && !e.idempotencyKey.startsWith("close-"));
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
    income: sorted(income, locale), expenses: sorted(expenses, locale),
    totalIncome, totalExpenses, netProfit: totalIncome - totalExpenses,
  };
}

export function balanceSheet(
  allEntries: readonly PostedEntry[], chart: readonly Account[], asAt = "", locale?: string,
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
  // Profit already closed into equity (3100) by a close- entry must not
  // be counted again as retained earnings.
  const closedIntoEquity = entries
    .filter((e) => e.idempotencyKey.startsWith("close-"))
    .flatMap((e) => e.lines)
    .filter((l) => roleOf(l.account, chart) === "equity")
    .reduce((n, l) => n - l.amountMinor, 0n);
  const retainedEarnings = profitLoss(entries, chart).netProfit - closedIntoEquity;
  return {
    assets: sorted(assets, locale), liabilities: sorted(liabilities, locale), equity: sorted(equity, locale),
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

export function balancesByCurrency(entries: readonly PostedEntry[]): Map<string, Map<string, bigint>> {
  const byCurrency = new Map<string, Map<string, bigint>>();
  for (const entry of entries) {
    const bucket = byCurrency.get(entry.currency) ?? new Map<string, bigint>();
    for (const line of entry.lines) bucket.set(line.account, (bucket.get(line.account) ?? 0n) + line.amountMinor);
    byCurrency.set(entry.currency, bucket);
  }
  return byCurrency;
}
export interface TaxSummaryRow { code: string; net: bigint; tax: bigint; output: bigint; input: bigint }

export function taxSummary(entries: readonly PostedEntry[], locale?: string): TaxSummaryRow[] {
  const byCode = new Map<string, TaxSummaryRow>();
  const rowFor = (code: string) => {
    const row = byCode.get(code) ?? { code, net: 0n, tax: 0n, output: 0n, input: 0n };
    byCode.set(code, row); return row;
  };
  for (const entry of entries) {
    const codedCodes = [...new Set(entry.lines.filter((l) => l.taxCode && !l.isTaxLine).map((l) => l.taxCode!))];
    for (const line of entry.lines) {
      if (line.taxCode && !line.isTaxLine) rowFor(line.taxCode).net += -line.amountMinor;
      if (line.isTaxLine) {
        const code = line.taxCode ?? (codedCodes.length === 1 ? codedCodes[0] : undefined);
        const target = code ? rowFor(code) : codedCodes.length > 1 ? rowFor("unattributed") : null;
        if (target) { target.tax += -line.amountMinor; if (line.amountMinor < 0n) target.output += -line.amountMinor; else target.input += line.amountMinor; }
      }
    }
  }
  return [...byCode.values()].sort((a, b) => compareNames(locale)(a.code, b.code));
}

export function reportCsv(rows: readonly { account: string; amount: bigint }[], exponent: number, headers: readonly [string, string] = ["Account", "Amount"], locale = "en-AU"): string {
  const separator = csvDecimalSeparatorForLocale(locale);
  const fmt = (n: bigint) => {
    const sign = n < 0n ? "-" : "";
    const abs = (n < 0n ? -n : n).toString().padStart(exponent + 1, "0");
    return exponent === 0 ? sign + abs
      : `${sign}${abs.slice(0, -exponent)}${separator}${abs.slice(-exponent)}`;
  };
  // Amounts are caller-formatted machine numbers: a negative
  // decimal-comma amount stays plain in a semicolon export.
  return serializeCsv([[headers[0], headers[1]],
    ...rows.map((r) => [r.account, csvRaw(fmt(r.amount))])], locale).trimEnd();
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
    id: newId(), account: roleAccountLabel(chart, "retained_earnings", "3100 Retained earnings"),
    description: "Year-end close", amountMinor: retained,
  });
  return lines;
}

export function comparativeReport(current: Map<string, bigint>, prior: Map<string, bigint>, locale?: string) {
  const keys = new Set([...current.keys(), ...prior.keys()]);
  return [...keys].sort(compareNames(locale)).map((account) => {
    const cur = current.get(account) ?? 0n;
    const prev = prior.get(account) ?? 0n;
    return { account, currentMinor: cur, priorMinor: prev, changeMinor: cur - prev };
  });
}
