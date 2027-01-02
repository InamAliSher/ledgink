// SPDX-License-Identifier: Apache-2.0
// Account ranking: exact code > code prefix > name prefix > name contains
// > fuzzy subsequence. Recent use breaks ties. Pure TypeScript.
import { foldText } from "./text-fold";
export interface Account {
  code: string;
  name: string;
  role: string;
  archived?: boolean | undefined;
}

export const accountLabel = (a: Account) => `${a.code} ${a.name}`;

// Resolve a system account by role from the company chart so renamed or
// renumbered charts keep working; fall back to the seed label only when
// no account carries the role.
export function roleAccountLabel(accounts: readonly Account[] | undefined, role: string, fallback: string): string {
  const hit = accounts?.find((a) => a.role === role && !a.archived);
  return hit ? accountLabel(hit) : fallback;
}
/** The main bank account: cash role narrowed by name, seed label last. */
export function bankAccountLabel(accounts: readonly Account[] | undefined): string {
  return roleAccountLabel(accounts?.filter((a) => /bank/i.test(a.name)), "cash", "1010 Bank — Main");
}
export function roleAccountCode(accounts: readonly Account[] | undefined, role: string, fallbackCode: string): string {
  return accounts?.find((a) => a.role === role && !a.archived)?.code ?? fallbackCode;
}

function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (const ch of haystack) if (ch === needle[i]) i++;
  return i >= needle.length;
}

interface Indexed { account: Account; code: string; name: string; label: string; squashed: string }
const indexCache = new WeakMap<readonly Account[], Indexed[]>();
function indexed(accounts: readonly Account[]): Indexed[] {
  let hit = indexCache.get(accounts);
  if (!hit) {
    hit = accounts.map((account) => {
      const code = foldText(account.code);
      const name = foldText(account.name);
      return { account, code, name, label: `${code} ${name}`, squashed: `${code}${name}`.replace(/ /g, "") };
    });
    indexCache.set(accounts, hit);
  }
  return hit;
}

export function rankAccounts(
  accounts: readonly Account[],
  query: string,
  recent: readonly string[] = [],
  limit = 8,
): Account[] {
  const q = foldText(query);
  if (!q) {
    const recentFirst = accounts.filter((a) => !a.archived).sort(
      (a, b) => recentIndex(recent, a) - recentIndex(recent, b),
    );
    return recentFirst.slice(0, limit);
  }
  const squashedQ = q.replace(/ /g, "");
  const scored: { account: Account; score: number }[] = [];
  for (const { account, code, name, label, squashed } of indexed(accounts)) {
    if (account.archived) continue;
    let score = -1;
    if (code === q) score = 0;
    else if (code.startsWith(q)) score = 1;
    else if (name.startsWith(q)) score = 2;
    else if (label.includes(q)) score = 3;
    else if (squashed.includes(squashedQ[0]!) && isSubsequence(squashedQ, squashed)) score = 4;
    if (score >= 0) scored.push({ account, score });
  }
  scored.sort((a, b) =>
    a.score - b.score ||
    recentIndex(recent, a.account) - recentIndex(recent, b.account) ||
    (a.account.code < b.account.code ? -1 : a.account.code > b.account.code ? 1 : 0),
  );
  return scored.slice(0, limit).map((s) => s.account);
}

function recentIndex(recent: readonly string[], account: Account): number {
  const i = recent.indexOf(accountLabel(account));
  return i >= 0 ? i : Number.MAX_SAFE_INTEGER;
}

export const SEED_ACCOUNTS: Account[] = [
  { code: "1000", name: "Cash", role: "cash" },
  { code: "1010", name: "Bank — Main", role: "cash" },
  { code: "1020", name: "Petty cash", role: "cash" },
  { code: "1100", name: "Accounts receivable", role: "ar_control" },
  { code: "1200", name: "Inventory", role: "inventory" },
  { code: "1500", name: "Fixed assets", role: "fixed_asset" },
  { code: "1510", name: "Accumulated depreciation", role: "fixed_asset" },
  { code: "2000", name: "Accounts payable", role: "ap_control" },
  { code: "2010", name: "Goods received not invoiced", role: "liability" },
  { code: "2100", name: "Tax payable", role: "tax_payable" },
  { code: "2110", name: "Tax receivable", role: "tax_receivable" },
  { code: "2120", name: "Withholding tax payable", role: "withholding_tax_payable" },
  { code: "2200", name: "Loans", role: "liability" },
  { code: "2250", name: "Super payable", role: "liability" },
  { code: "3000", name: "Owner equity", role: "equity" },
  { code: "3100", name: "Retained earnings", role: "retained_earnings" },
  { code: "4000", name: "Sales", role: "revenue" },
  { code: "4100", name: "Other income", role: "revenue" },
  { code: "5000", name: "Rent", role: "expense" },
  { code: "5100", name: "Salaries", role: "expense" },
  { code: "5150", name: "Cost of goods sold", role: "expense" },
  { code: "5200", name: "Utilities", role: "expense" },
  { code: "5300", name: "Bank fees", role: "expense" },
  { code: "5500", name: "Depreciation", role: "expense" },
  { code: "4900", name: "FX gain/loss", role: "revenue" },
  { code: "5600", name: "Interest expense", role: "expense" },
  { code: "2150", name: "Employee reimbursements", role: "liability" },
  { code: "5700", name: "Travel and mileage", role: "expense" },
  { code: "5400", name: "Cash on hand", role: "cash" },
];

/** Deterministic 10,000-account fixture for ranking/performance proof. */
export function generateAccounts(count = 10_000): Account[] {
  const roles = ["cash", "revenue", "expense", "liability", "equity"];
  return Array.from({ length: count }, (_, i) => ({
    code: String(1000 + i),
    name: `Account ${i} ${i % 97 === 0 ? "کرایہ" : ""}`.trim(),
    role: roles[i % roles.length]!,
  }));
}

export const ACCOUNT_ROLE_LABELS: Record<string, string> = {
  cash: "Cash", ar_control: "Receivables control", inventory: "Inventory",
  fixed_asset: "Fixed asset", ap_control: "Payables control", liability: "Liability",
  tax_payable: "Tax payable", tax_receivable: "Tax receivable",
  withholding_tax_payable: "Withholding tax payable", withholding_tax_receivable: "Withholding tax receivable", equity: "Equity", retained_earnings: "Retained earnings",
  revenue: "Revenue", expense: "Expense",
};
export const accountRoleLabel = (role: string) => ACCOUNT_ROLE_LABELS[role] ?? role;
