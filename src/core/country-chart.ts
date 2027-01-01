// SPDX-License-Identifier: Apache-2.0
// Country chart starters: the shared chart plus jurisdiction accounts.
// Core codes and labels stay identical in every country, so tax packs,
// reports and saved books never orphan when a chart is renamed.
import { SEED_ACCOUNTS, type Account } from "./accounts";

const EXTRA: Record<string, Account[]> = {
  AU: [{ code: "2130", name: "PAYG withholding payable", role: "withholding_tax_payable" },
    { code: "2140", name: "Superannuation payable", role: "liability" }],
  PK: [{ code: "2130", name: "Withholding tax receivable", role: "withholding_tax_receivable" }],
  GB: [{ code: "2130", name: "PAYE payable", role: "withholding_tax_payable" }],
  IN: [{ code: "2130", name: "TDS receivable", role: "withholding_tax_receivable" },
    { code: "2140", name: "PF payable", role: "liability" }],
  AE: [{ code: "2130", name: "Corporate tax payable", role: "tax_payable" }],
  SA: [{ code: "2130", name: "Zakat payable", role: "tax_payable" }],
  DE: [{ code: "2130", name: "Wages tax payable", role: "withholding_tax_payable" }],
  FR: [{ code: "2130", name: "Social charges payable", role: "liability" }],
  ES: [{ code: "2130", name: "Social security payable", role: "liability" }],
  CA: [{ code: "2130", name: "Payroll deductions payable", role: "withholding_tax_payable" }],
  US: [{ code: "2130", name: "Payroll taxes payable", role: "withholding_tax_payable" }],
  BR: [{ code: "2130", name: "INSS payable", role: "liability" }],
};
export function chartForCountry(country: string): Account[] {
  const extra = (EXTRA[country] ?? []).filter(
    (a) => !SEED_ACCOUNTS.some((s) => s.code === a.code));
  return [...SEED_ACCOUNTS, ...extra].sort((a, b) => a.code.localeCompare(b.code));
}
export const countryChartCountries = Object.keys(EXTRA);
