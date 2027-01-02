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
  const delimiter = detectCsvDelimiter(text);
  const rows = parseCsvRows(text, delimiter);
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
  rows.slice(1).forEach((cells, i) => {
    const account = cells[accountIdx] ?? "";
    const debitText = (cells[debitIdx] ?? "").replace(/[$€£]/g, "").trim();
    const creditText = (cells[creditIdx] ?? "").replace(/[$€£]/g, "").trim();
    if (!account && !debitText && !creditText) return;
    if (!account) { errors.push(`Row ${i + 2}: missing account`); return; }
    const debit = debitText ? parseMoney(debitText, currency, moneyLocale) : null;
    const credit = creditText ? parseMoney(creditText, currency, moneyLocale) : null;
    if ((debit && !debit.ok) || (credit && !credit.ok)) {
      errors.push(`Row ${i + 2}: invalid amount`); return;
    }
    const amount = (debit?.ok ? debit.amountMinor : 0n) - (credit?.ok ? credit.amountMinor : 0n);
    if (amount === 0n) return;
    if (dateIdx >= 0 && (cells[dateIdx] ?? "").trim()) {
      const rowDate = normaliseDate(cells[dateIdx] ?? "");
      if (!rowDate) { errors.push(`Row ${i + 2}: unreadable date "${cells[dateIdx]}"`); return; }
      if (!date) date = rowDate;
    }
    lines.push({ id: makeId(), account,
      description: descIdx >= 0 ? cells[descIdx] ?? "" : "", amountMinor: amount });
  });
  return { lines, date, errors, source };
}
