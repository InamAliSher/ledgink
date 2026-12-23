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

export function profitLoss(entries: readonly PostedEntry[], chart: readonly Account[]): ProfitLoss {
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

export function balanceSheet(entries: readonly PostedEntry[], chart: readonly Account[]): BalanceSheet {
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
