// SPDX-License-Identifier: Apache-2.0
import { ACCOUNT_ROLE_LABELS, type Account } from "./accounts";
import { normaliseDecimalDigits } from "./decimal";
import { foldText } from "./text-fold";
import { parseCsvRows } from "./csv";
import { truncateText } from "./share-feedback";

/** Import borders, matching the bank statement caps: pasted text,
 *  row count and the error list are bounded, and truncation is
 *  reported instead of silently dropping accounts. */
export const MAX_CHART_IMPORT_CHARS = 1_000_000;
export const MAX_CHART_IMPORT_ROWS = 10_000;
export const MAX_CHART_IMPORT_ERRORS = 100;
const ROLES = ["cash", "ar_control", "inventory", "fixed_asset", "ap_control", "liability",
  "tax_payable", "tax_receivable", "withholding_tax_payable",
  "withholding_tax_receivable", "equity", "retained_earnings", "revenue", "expense"];
// Roles that system postings resolve to a single account. A second live
// account with one of these roles would be silently shadowed by the
// first, so an import that would create one is skipped and reported.
const SINGLETON_ROLES = new Set(["ar_control", "ap_control", "inventory", "retained_earnings",
  "tax_payable", "tax_receivable", "withholding_tax_payable", "withholding_tax_receivable"]);
// Role words other accounting exports use, plus this app's own role
// labels, mapped onto the shipped role set. A generic asset/liability
// type maps to the generic balance-sheet role for that side.
const ROLE_ALIASES: Record<string, string> = {
  bank: "cash", "cash and bank": "cash", "accounts receivable": "ar_control",
  receivable: "ar_control", receivables: "ar_control", stock: "inventory",
  asset: "fixed_asset", assets: "fixed_asset", "fixed assets": "fixed_asset",
  "accounts payable": "ap_control", payable: "ap_control", payables: "ap_control",
  liabilities: "liability", "current liability": "liability",
  "non-current liability": "liability", "long term liability": "liability",
  "tax payable": "tax_payable", "tax receivable": "tax_receivable",
  income: "revenue", sales: "revenue", expenses: "expense",
  "retained earnings": "retained_earnings",
};
function resolveRole(raw: string): string | null {
  const folded = foldText(raw).replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!folded) return null;
  const byId = ROLES.find((r) => foldText(r).replace(/_/g, " ") === folded);
  if (byId) return byId;
  const byLabel = ROLES.find((r) => foldText(ACCOUNT_ROLE_LABELS[r] ?? "") === folded);
  return byLabel ?? ROLE_ALIASES[folded] ?? null;
}
export function roleForCode(code: string): string {
  // Seed-chart ranges first (1000s cash, 1100 receivables, 1200 stock,
  // 1500s fixed assets, 2000 payables, 2100s tax), then the leading
  // digit convention. A bare 1xxx account is an asset, not an expense.
  const n = Number(code);
  if (Number.isInteger(n)) {
    if (n >= 1000 && n < 1100) return "cash";
    if (n >= 1100 && n < 1200) return "ar_control";
    if (n >= 1200 && n < 1300) return "inventory";
    if (n >= 2000 && n < 2010) return "ap_control";
    if (n >= 2100 && n < 2120) return "tax_payable";
    if (n >= 2120 && n < 2130) return "withholding_tax_payable";
    if (n >= 3100 && n < 3200) return "retained_earnings";
  }
  const first = code[0];
  return first === "1" ? "fixed_asset" : first === "2" ? "liability"
    : first === "3" ? "equity" : first === "4" ? "revenue" : "expense";
}
export function parseChartCsv(text: string, existing: Account[]) {
  const accounts: Account[] = []; const errors: string[] = [];
  let truncated = text.length > MAX_CHART_IMPORT_CHARS;
  const pushError = (message: string) => {
    if (errors.length < MAX_CHART_IMPORT_ERRORS) errors.push(message);
    else truncated = true;
  };
  // Codes compare numerically, so 01010 cannot shadow 1010.
  const seen = new Set(existing.map((a) => a.code.replace(/^0+(?=\d)/, "")));
  const liveRoles = new Set(existing.filter((a) => !a.archived).map((a) => a.role));
  const rows = parseCsvRows(truncateText(text, MAX_CHART_IMPORT_CHARS), undefined, MAX_CHART_IMPORT_ROWS + 2);
  if (rows.length > MAX_CHART_IMPORT_ROWS + 1) truncated = true;
  rows.slice(0, MAX_CHART_IMPORT_ROWS + 1).forEach((cells, i) => {
    if (i === 0 && /code|account|konto|cuenta|conta|compte|akaun|کھاتہ|حساب|खाता/i.test(cells.join(" "))
      && !/^\d/.test(normaliseDecimalDigits((cells[0] ?? "").trim()))) return;
    const [rawCode, rawName, rawRole] = cells;
    const code = normaliseDecimalDigits((rawCode ?? "").trim());
    const name = (rawName ?? "").trim();
    const roleText = (rawRole ?? "").trim();
    if (!code || !/^\d{1,12}$/.test(code) || !name || name.length > 120
      || [...name].some((ch) => { const c = ch.codePointAt(0) ?? 0; return c < 0x20 || c === 0x7f; })) {
      pushError(`Row ${i + 1}: needs numeric code and name`); return;
    }
    if (seen.has(code.replace(/^0+(?=\d)/, ""))) { pushError(`Row ${i + 1}: code ${code} already exists, skipped`); return; }
    const role = roleText ? resolveRole(roleText) : roleForCode(code);
    if (!role) { pushError(`Row ${i + 1}: unknown role ${truncateText(roleText, 64)}, skipped`); return; }
    if (SINGLETON_ROLES.has(role) && liveRoles.has(role)) {
      pushError(`Row ${i + 1}: role ${role} already exists, skipped`); return;
    }
    seen.add(code.replace(/^0+(?=\d)/, ""));
    liveRoles.add(role);
    accounts.push({ code, name, role });
  });
  if (truncated) errors.push(
    `Chart import stopped at ${MAX_CHART_IMPORT_ROWS} rows. Split the chart and import the rest`);
  return { accounts, errors };
}
