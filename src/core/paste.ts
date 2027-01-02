// SPDX-License-Identifier: Apache-2.0
// Paste from spreadsheets: TSV (Excel/Sheets) and CSV with quotes.
// Parse produces a preview with per-cell errors; nothing applies silently.
import { parseMoney, type CurrencyCode } from "./money";
import type { JournalLine } from "./journal";
import { foldText } from "./text-fold";
import { detectCsvDelimiter, parseCsvRows } from "./csv";

interface PasteRow {
  account: string;
  description: string;
  taxCode: string;
  debit: bigint;
  credit: bigint;
  errors: string[];
}
export interface PastePreview {
  rows: PasteRow[];
  errorCount: number;
  truncated: boolean;
}
export const MAX_PASTE_CHARS = 1_000_000;
export const MAX_PASTE_ROWS = 10_000;
const MAX_PASTE_CELLS = 20;
const capField = (value: string, max: number) => value.slice(0, max);

const HEADER_NAMES = new Set(["account", "description", "debit", "credit", "tax", "amount",
  "konto", "beschreibung", "soll", "haben", "cuenta", "descripcion", "debe", "haber",
  "conta", "descricao", "debito", "credito", "compte", "akaun", "keterangan", "penerangan",
  "کھاتہ", "تفصیل", "ڈیبٹ", "کریڈٹ", "حساب", "الوصف", "مدين", "دائن", "खाता", "विवरण"]);
const isHeader = (cells: string[]) =>
  cells.some((c) => HEADER_NAMES.has(foldText(c)));

/**
 * Columns: Account, Description, [Tax], Debit, Credit.
 * A 4-column paste is read without tax; 5 with. Header row is skipped.
 * Parenthesised amounts are negative, as spreadsheets export them.
 */
export function parsePaste(text: string, currency: CurrencyCode): PastePreview {
  let truncated = text.length > MAX_PASTE_CHARS;
  const input = truncated ? text.slice(0, MAX_PASTE_CHARS) : text;
  const delimiter = detectCsvDelimiter(input);
  const moneyLocale = delimiter === ";" ? "de-DE" : "en-AU";
  const rows: PasteRow[] = [];
  let columns: Record<string, number> | null = null;
  for (const parsed of parseCsvRows(input, delimiter)) {
    if (rows.length >= MAX_PASTE_ROWS) { truncated = true; break; }
    if (parsed.length > MAX_PASTE_CELLS) truncated = true;
    const cells = parsed.slice(0, MAX_PASTE_CELLS).map((c) => c.trim());
    if (!columns && rows.length === 0 && isHeader(cells)) {
      columns = {};
      cells.forEach((cell, index) => {
        const name = foldText(cell).replace(/ /g, "");
        if (["account", "accountcode", "code", "konto", "cuenta", "conta", "compte", "akaun", "کھاتہ", "حساب", "खाता"].includes(name)) columns!.account = index;
        else if (["description", "memo", "details", "beschreibung", "descripcion", "descricao", "keterangan", "penerangan", "تفصیل", "الوصف", "विवरण"].includes(name)) columns!.description = index;
        else if (name === "tax" || name === "taxcode" || name === "gst" || name === "vat") columns!.taxCode = index;
        else if (["debit", "dr", "soll", "debe", "debito", "ڈیبٹ", "مدين"].includes(name)) columns!.debit = index;
        else if (["credit", "cr", "haben", "haber", "credito", "kredit", "کریڈٹ", "دائن"].includes(name)) columns!.credit = index;
        else if (name === "amount" || name === "signedamount") columns!.amount = index;
      });
      continue;
    }
    const hasTax = cells.length >= 5;
    const pick = (name: string, fallback: number) =>
      columns && columns[name] !== undefined ? (cells[columns[name]!] ?? "") : (cells[fallback] ?? "");
    const account = capField(pick("account", 0), 200);
    const description = capField(pick("description", 1), 1000);
    const taxCode = capField(columns ? pick("taxCode", -1) : (hasTax ? (cells[2] ?? "") : ""), 32);
    let debitText = capField(columns ? pick("debit", -1) : (hasTax ? (cells[3] ?? "") : (cells[2] ?? "")), 64);
    let creditText = capField(columns ? pick("credit", -1) : (hasTax ? (cells[4] ?? "") : (cells[3] ?? "")), 64);
    if (columns?.amount !== undefined && !debitText && !creditText) {
      const amount = cells[columns.amount] ?? "";
      if (amount.startsWith("-") || /^\(.*\)$/.test(amount)) creditText = amount.replace(/^-/, "");
      else debitText = amount;
    }
    const errors: string[] = [];
    const parseSide = (value: string, label: string): bigint => {
      if (!value) return 0n;
      const negative = /^\(.*\)$/.test(value);
      const cleaned = value.replace(/[()]/g, "");
      const parsed = parseMoney(cleaned, currency, moneyLocale);
      if (!parsed.ok) { errors.push(`${label}: ${parsed.error}`); return 0n; }
      return negative ? -parsed.amountMinor : parsed.amountMinor;
    };
    const debit = parseSide(debitText, "Debit");
    const credit = parseSide(creditText, "Credit");
    if (debit !== 0n && credit !== 0n) errors.push("Both debit and credit set");
    if (!account && (debit !== 0n || credit !== 0n)) errors.push("Account missing");
    rows.push({ account, description, taxCode, debit, credit, errors });
  }
  return { rows, truncated,
    errorCount: rows.reduce((n, r) => n + r.errors.length, 0) + (truncated ? 1 : 0) };
}

/** Apply a preview at a start row as one undoable replace. */
export function applyPaste(
  lines: readonly JournalLine[],
  startRow: number,
  preview: PastePreview,
  newId: () => string,
): JournalLine[] {
  const result = lines.map((l) => ({ ...l }));
  const start = Number.isSafeInteger(startRow) && startRow > 0 ? startRow : 0;
  preview.rows.slice(0, MAX_PASTE_ROWS).forEach((row, i) => {
    const amountMinor = row.debit !== 0n ? row.debit : -row.credit;
    const line: JournalLine = {
      id: result[start + i]?.id ?? newId(),
      account: row.account,
      description: row.description,
      taxCode: row.taxCode || undefined,
      amountMinor,
    };
    if (start + i < result.length) result[start + i] = line;
    else result.push(line);
  });
  return result;
}
