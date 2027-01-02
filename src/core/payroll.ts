// SPDX-License-Identifier: Apache-2.0
// Payroll journal import: employee,gross,tax withheld,super,net.
// Validates gross = tax + net per row; posts one balanced journal.
import type { JournalLine } from "./journal";
import { parseMoney } from "./money";
import { roleAccountLabel, type Account } from "./accounts";
import { taxAccountLabel } from "./tax";
import { detectCsvDelimiter, parseCsvRows } from "./csv";
import { foldText } from "./text-fold";
import { truncateText } from "./share-feedback";

export const MAX_PAYROLL_IMPORT_CHARS = 1_000_000;
export const MAX_PAYROLL_IMPORT_ROWS = 10_000;
export const MAX_PAYROLL_EMPLOYEE_CHARS = 200;
export const MAX_PAYROLL_ERRORS = 100;

export interface PayrollRow {
  employee: string;
  grossMinor: bigint;
  taxMinor: bigint;
  superMinor: bigint;
  netMinor: bigint;
}

export function parsePayrollCsv(text: string, currency: string): {
  rows: PayrollRow[]; errors: string[];
} {
  const rows: PayrollRow[] = [];
  const errors: string[] = [];
  let truncated = text.length > MAX_PAYROLL_IMPORT_CHARS;
  const input = truncateText(text, MAX_PAYROLL_IMPORT_CHARS);
  const delimiter = detectCsvDelimiter(input.slice(0, 65_536));
  const moneyLocale = delimiter === ";" ? "de-DE" : "en-AU";
  const pushError = (m: string) => { if (errors.length < MAX_PAYROLL_ERRORS) errors.push(m); else truncated = true; };
  const parsedRows = parseCsvRows(input, delimiter, MAX_PAYROLL_IMPORT_ROWS + 2);
  if (parsedRows.length > MAX_PAYROLL_IMPORT_ROWS + 1) truncated = true;
  parsedRows.slice(0, MAX_PAYROLL_IMPORT_ROWS + 1).forEach((cells, i) => {
    if (i === 0 && ["employee", "name", "mitarbeiter", "empleado", "funcionario",
      "employe", "pekerja", "nama", "ملازم", "موظف", "कर्मचारी"].includes(foldText(cells[0] ?? ""))) return;
    const [rawEmployee, gross, tax, superAmt, net] = cells;
    const employee = truncateText(rawEmployee ?? "", MAX_PAYROLL_EMPLOYEE_CHARS);
    const parsed = [gross, tax, superAmt, net].map((v) => parseMoney(v ?? "", currency, moneyLocale));
    if (!employee || parsed.some((p) => !p.ok)) {
      pushError(`Row ${i + 1}: unreadable payroll row`);
      return;
    }
    const [g, t, s, n] = parsed.map((p) => (p.ok ? p.amountMinor : 0n)) as
      [bigint, bigint, bigint, bigint];
    if (g < 0n || t < 0n || s < 0n || n < 0n) {
      pushError(`Row ${i + 1} ${employee}: payroll amounts cannot be negative`);
      return;
    }
    if (g !== t + n) {
      pushError(`Row ${i + 1} ${employee}: gross does not equal tax + net`);
      return;
    }
    rows.push({ employee, grossMinor: g, taxMinor: t, superMinor: s, netMinor: n });
  });
  if (truncated) errors.push(
    `Payroll import stopped at ${MAX_PAYROLL_IMPORT_ROWS} rows. Split the payroll and import the rest`);
  return { rows, errors };
}

export function payrollTerms(country: string): { contribution: string; tax: string } {
  if (country === "AU") return { contribution: "super", tax: "PAYG withholding" };
  if (country === "PK") return { contribution: "provident fund", tax: "salary tax withheld" };
  if (country === "GB") return { contribution: "pension", tax: "PAYE tax withheld" };
  return { contribution: "retirement contribution", tax: "tax withheld" };
}
export function payrollLines(rows: readonly PayrollRow[], newId: () => string, country = "", accounts?: readonly Account[]): JournalLine[] {
  // Defence in depth for rows built outside the CSV parser (payslip
  // panel, restored state): a negative component would be silently
  // dropped by the > 0 line guards below and unbalance the journal,
  // so refuse instead of posting a journal that does not balance.
  for (const r of rows) {
    if (r.grossMinor < 0n || r.taxMinor < 0n || r.superMinor < 0n || r.netMinor < 0n) {
      throw new Error(`Payroll amounts cannot be negative for ${r.employee}`);
    }
    if (r.grossMinor !== r.taxMinor + r.netMinor) {
      throw new Error(`Payroll gross does not equal tax + net for ${r.employee}`);
    }
  }
  const terms = payrollTerms(country);
  const total = (pick: (r: PayrollRow) => bigint) => rows.reduce((n, r) => n + pick(r), 0n);
  const gross = total((r) => r.grossMinor);
  const tax = total((r) => r.taxMinor);
  const superAmt = total((r) => r.superMinor);
  const net = total((r) => r.netMinor);
  const lines: JournalLine[] = [
    { id: newId(), account: roleAccountLabel(accounts?.filter((a) => /salar/i.test(a.name)), "expense", "5100 Salaries"), description: `Payroll gross ${rows.length} employees`, amountMinor: gross },
  ];
  if (superAmt > 0n) {
    lines.push({ id: newId(), account: roleAccountLabel(accounts?.filter((a) => /salar/i.test(a.name)), "expense", "5100 Salaries"), description: `${terms.contribution} expense`, amountMinor: superAmt });
    lines.push({ id: newId(), account: roleAccountLabel(accounts?.filter((a) => /super|pension|provident/i.test(a.name)), "liability", "2250 Super payable"), description: `${terms.contribution} payable`, amountMinor: -superAmt });
  }
  if (tax > 0n) {
    lines.push({ id: newId(), account: taxAccountLabel(accounts, "withholding_tax_payable"), description: `${terms.tax} payable`, amountMinor: -tax });
  }
  lines.push({ id: newId(), account: roleAccountLabel(accounts?.filter((a) => /bank/i.test(a.name)), "cash", "1010 Bank — Main"), description: "Net pay", amountMinor: -net });
  return lines;
}

export function payrollSummary(rows: readonly PayrollRow[]) {
  const total = (pick: (r: PayrollRow) => bigint) => rows.reduce((n, r) => n + pick(r), 0n);
  return {
    employees: rows.length,
    grossMinor: total((r) => r.grossMinor),
    taxMinor: total((r) => r.taxMinor),
    superMinor: total((r) => r.superMinor),
    netMinor: total((r) => r.netMinor),
  };
}
