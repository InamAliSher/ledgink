// SPDX-License-Identifier: Apache-2.0
import type { Account } from "./accounts";
import { normaliseDecimalDigits } from "./decimal";
import { foldText } from "./text-fold";
import { parseCsvRows } from "./csv";
const ROLES = ["cash", "ar_control", "inventory", "fixed_asset", "ap_control", "liability",
  "tax_payable", "tax_receivable", "withholding_tax_payable",
  "withholding_tax_receivable", "equity", "retained_earnings", "revenue", "expense"];
export function roleForCode(code: string): string {
  const first = code[0];
  return first === "1" ? "fixed_asset" : first === "2" ? "liability"
    : first === "3" ? "equity" : first === "4" ? "revenue" : "expense";
}
export function parseChartCsv(text: string, existing: Account[]) {
  const accounts: Account[] = []; const errors: string[] = [];
  const seen = new Set(existing.map((a) => a.code));
  parseCsvRows(text).forEach((cells, i) => {
    if (i === 0 && /code|account|konto|cuenta|conta|compte|akaun|کھاتہ|حساب|खाता/i.test(cells.join(" "))
      && !/^\d/.test(normaliseDecimalDigits(cells[0] ?? ""))) return;
    const [rawCode, name, role] = cells;
    const code = normaliseDecimalDigits(rawCode ?? "");
    if (!code || !/^\d+$/.test(code) || !name) { errors.push(`Row ${i + 1}: needs numeric code and name`); return; }
    if (seen.has(code)) { errors.push(`Row ${i + 1}: code ${code} already exists, skipped`); return; }
    seen.add(code);
    accounts.push({ code, name, role: ROLES.find((r) => foldText(r) === foldText(role ?? "")) ?? roleForCode(code) });
  });
  return { accounts, errors };
}
