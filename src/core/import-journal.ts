// SPDX-License-Identifier: Apache-2.0
// Import journal CSV exported from Xero or QuickBooks Online.
// Header-driven: finds Date, Account, Description/Memo, Debit, Credit
// columns wherever they sit. Rows become one draft for review; nothing
// posts silently.
import { parseMoney, type CurrencyCode } from "./money";
import { foldText } from "./text-fold";
import { detectCsvDelimiter, parseCsvRows } from "./csv";
import { calendarIso } from "./dates";
import type { JournalLine } from "./journal";
import { truncateText } from "./share-feedback";

/** Import borders, matching the bank statement caps: pasted text,
 *  row count, field length and the error list are bounded, and
 *  truncation is reported instead of silently dropping lines. */
export const MAX_JOURNAL_IMPORT_CHARS = 2_000_000;
export const MAX_JOURNAL_IMPORT_ROWS = 20_000;
export const MAX_JOURNAL_IMPORT_ERRORS = 100;

export interface ImportResult { lines: JournalLine[]; date: string | null; errors: string[]; source: string }

const normaliseDate = (raw: string): string | null => {
  const value = raw.trim();
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/);
  if (iso) return calendarIso(+iso[1]!, +iso[2]!, +iso[3]!);
  const m = value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (!m) return null;
  const [, a, b, y] = m;
  // Xero AU exports dd/mm/yyyy; QBO US exports mm/dd/yyyy. Ambiguous
  // values default to dd/mm; values over 12 decide themselves.
  const day = Number(a) > 12 ? Number(a) : Number(b) > 12 ? Number(b) : Number(a);
  const month = day === Number(a) ? Number(b) : Number(a);
  return calendarIso(Number(y), month, day);
};

// Header names in every interface language, folded for matching.
const HEADER_ALIASES: Record<string, string[]> = {
  account: ["account", "konto", "cuenta", "conta", "compte", "akaun", "کھاتہ", "حساب", "खाता"],
  debit: ["debit", "soll", "debe", "debito", "ڈیبٹ", "مدين"],
  credit: ["credit", "haben", "haber", "credito", "kredit", "کریڈٹ", "دائن"],
  date: ["date", "datum", "fecha", "data", "tanggal", "tarikh", "تاریخ", "التاريخ", "दिनांक"],
  description: ["description", "memo", "narration", "name", "beschreibung", "descripcion",
    "descricao", "keterangan", "penerangan", "تفصیل", "الوصف", "विवरण"],
};

export function parseJournalCsv(text: string, currency: CurrencyCode, makeId: () => string): ImportResult {
  let truncated = text.length > MAX_JOURNAL_IMPORT_CHARS;
  const input = truncateText(text, MAX_JOURNAL_IMPORT_CHARS);
  const delimiter = detectCsvDelimiter(input.slice(0, 65_536));
  const rows = parseCsvRows(input, delimiter, MAX_JOURNAL_IMPORT_ROWS + 2);
  if (rows.length > MAX_JOURNAL_IMPORT_ROWS + 1) truncated = true;
  const moneyLocale = delimiter === ";" ? "de-DE" : "en-AU";
  const errors: string[] = [];
  if (!rows.length) return { lines: [], date: null, errors: ["No rows"], source: "unknown" };
  const header = rows[0]!.map((c) => foldText(c));
  const find = (field: string) => header.findIndex(
    (h) => HEADER_ALIASES[field]!.some((n) => h.includes(foldText(n))));
  const accountIdx = find("account");
  const debitIdx = find("debit");
  const creditIdx = find("credit");
  const dateIdx = find("date");
  const used = new Set([accountIdx, debitIdx, creditIdx, dateIdx]);
  const descIdx = header.findIndex((h, i) => !used.has(i)
    && HEADER_ALIASES.description!.some((n) => h.includes(foldText(n))));
  if (accountIdx < 0 || debitIdx < 0 || creditIdx < 0) {
    return { lines: [], date: null, source: "unknown",
      errors: ["Header needs Account, Debit and Credit columns (Xero or QuickBooks journal export)"] };
  }
  const source = header.some((h) => h.includes("transaction type") || h === "num")
    ? "QuickBooks Online" : "Xero";
  const lines: JournalLine[] = [];
  let date: string | null = null;
  const pushError = (message: string) => {
    if (errors.length < MAX_JOURNAL_IMPORT_ERRORS) errors.push(message);
    else truncated = true;
  };
  rows.slice(1, MAX_JOURNAL_IMPORT_ROWS + 1).forEach((cells, i) => {
    const account = truncateText((cells[accountIdx] ?? "").trim(), 200);
    const debitText = (cells[debitIdx] ?? "").replace(/[$€£]/g, "").trim();
    const creditText = (cells[creditIdx] ?? "").replace(/[$€£]/g, "").trim();
    if (!account && !debitText && !creditText) return;
    if (!account) { pushError(`Row ${i + 2}: missing account`); return; }
    const debit = debitText ? parseMoney(debitText, currency, moneyLocale) : null;
    const credit = creditText ? parseMoney(creditText, currency, moneyLocale) : null;
    if ((debit && !debit.ok) || (credit && !credit.ok)) {
      pushError(`Row ${i + 2}: invalid amount`); return;
    }
    const amount = (debit?.ok ? debit.amountMinor : 0n) - (credit?.ok ? credit.amountMinor : 0n);
    if (amount === 0n) return;
    if (dateIdx >= 0 && (cells[dateIdx] ?? "").trim()) {
      const rowDate = normaliseDate(cells[dateIdx] ?? "");
      if (!rowDate) { pushError(`Row ${i + 2}: unreadable date "${truncateText(cells[dateIdx] ?? "", 64)}"`); return; }
      if (!date) date = rowDate;
    }
    lines.push({ id: makeId(), account,
      description: descIdx >= 0 ? truncateText(cells[descIdx] ?? "", 1_000) : "", amountMinor: amount });
  });
  if (truncated) errors.push(
    `Journal import stopped at ${MAX_JOURNAL_IMPORT_ROWS} lines. Split the journal and import the rest`);
  return { lines, date, errors, source };
}
