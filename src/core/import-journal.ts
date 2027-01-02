// SPDX-License-Identifier: Apache-2.0
// Import journal CSV exported from Xero or QuickBooks Online.
// Header-driven: finds Date, Account, Description/Memo, Debit, Credit
// columns wherever they sit. Rows become one draft for review; nothing
// posts silently.
import { parseMoney, type CurrencyCode } from "./money";
import { foldText } from "./text-fold";
import type { JournalLine } from "./journal";

export interface ImportResult { lines: JournalLine[]; date: string | null; errors: string[]; source: string }

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = ""; let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i++; }
      else if (ch === '"') quoted = false;
      else current += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { cells.push(current); current = ""; }
    else current += ch;
  }
  cells.push(current);
  return cells.map((c) => c.trim());
}

const normaliseDate = (raw: string): string | null => {
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  const m = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (!m) return null;
  const [, a, b, y] = m;
  // Xero AU exports dd/mm/yyyy; QBO US exports mm/dd/yyyy. Ambiguous
  // values default to dd/mm; values over 12 decide themselves.
  const day = Number(a) > 12 ? Number(a) : Number(b) > 12 ? Number(b) : Number(a);
  const month = day === Number(a) ? Number(b) : Number(a);
  return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

export function parseJournalCsv(text: string, currency: CurrencyCode, makeId: () => string): ImportResult {
  const rows = text.split(/\r?\n/).filter((r) => r.trim()).map(splitCsvLine);
  const errors: string[] = [];
  if (!rows.length) return { lines: [], date: null, errors: ["No rows"], source: "unknown" };
  const header = rows[0]!.map((c) => foldText(c));
  const find = (...names: string[]) => header.findIndex((h) => names.some((n) => h.includes(n)));
  const accountIdx = find("account");
  const debitIdx = find("debit");
  const creditIdx = find("credit");
  const dateIdx = find("date");
  const descIdx = find("description", "memo", "narration", "name");
  if (accountIdx < 0 || debitIdx < 0 || creditIdx < 0) {
    return { lines: [], date: null, source: "unknown",
      errors: ["Header needs Account, Debit and Credit columns (Xero or QuickBooks journal export)"] };
  }
  const source = header.some((h) => h.includes("transaction type") || h === "num")
    ? "QuickBooks Online" : "Xero";
  const lines: JournalLine[] = [];
  let date: string | null = null;
  rows.slice(1).forEach((cells, i) => {
    const account = cells[accountIdx] ?? "";
    const debitText = (cells[debitIdx] ?? "").replace(/[$,]/g, "");
    const creditText = (cells[creditIdx] ?? "").replace(/[$,]/g, "");
    if (!account && !debitText && !creditText) return;
    if (!account) { errors.push(`Row ${i + 2}: missing account`); return; }
    const debit = debitText ? parseMoney(debitText, currency) : null;
    const credit = creditText ? parseMoney(creditText, currency) : null;
    if ((debit && !debit.ok) || (credit && !credit.ok)) {
      errors.push(`Row ${i + 2}: invalid amount`); return;
    }
    const amount = (debit?.ok ? debit.amountMinor : 0n) - (credit?.ok ? credit.amountMinor : 0n);
    if (amount === 0n) return;
    if (dateIdx >= 0 && !date) date = normaliseDate(cells[dateIdx] ?? "");
    lines.push({ id: makeId(), account,
      description: descIdx >= 0 ? cells[descIdx] ?? "" : "", amountMinor: amount });
  });
  return { lines, date, errors, source };
}
