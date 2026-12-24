// SPDX-License-Identifier: Apache-2.0
// Paste from spreadsheets: TSV (Excel/Sheets) and CSV with quotes.
// Parse produces a preview with per-cell errors; nothing applies silently.
import { parseMoney, type CurrencyCode } from "./money";
import type { JournalLine } from "./journal";

export interface PasteRow {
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
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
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
  return cells;
}

const isHeader = (cells: string[]) =>
  cells.some((c) => /^(account|description|debit|credit|tax|amount)$/i.test(c.trim()));

/**
 * Columns: Account, Description, [Tax], Debit, Credit.
 * A 4-column paste is read without tax; 5 with. Header row is skipped.
 * Parenthesised amounts are negative, as spreadsheets export them.
 */
export function parsePaste(text: string, currency: CurrencyCode): PastePreview {
  const rawLines = text.replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim() !== "");
  const rows: PasteRow[] = [];
  for (const raw of rawLines) {
    const cells = (raw.includes("\t") ? raw.split("\t") : splitCsvLine(raw)).map((c) => c.trim());
    if (rows.length === 0 && isHeader(cells)) continue;
    const hasTax = cells.length >= 5;
    const [account = "", description = ""] = cells;
    const taxCode = hasTax ? (cells[2] ?? "") : "";
    const debitText = hasTax ? (cells[3] ?? "") : (cells[2] ?? "");
    const creditText = hasTax ? (cells[4] ?? "") : (cells[3] ?? "");
    const errors: string[] = [];
    const parseSide = (value: string, label: string): bigint => {
      if (!value) return 0n;
      const negative = /^\(.*\)$/.test(value);
      const cleaned = value.replace(/[()]/g, "");
      const parsed = parseMoney(cleaned, currency);
      if (!parsed.ok) { errors.push(`${label}: ${parsed.error}`); return 0n; }
      return negative ? -parsed.amountMinor : parsed.amountMinor;
    };
    const debit = parseSide(debitText, "Debit");
    const credit = parseSide(creditText, "Credit");
    if (debit !== 0n && credit !== 0n) errors.push("Both debit and credit set");
    if (!account && (debit !== 0n || credit !== 0n)) errors.push("Account missing");
    rows.push({ account, description, taxCode, debit, credit, errors });
  }
  return { rows, errorCount: rows.reduce((n, r) => n + r.errors.length, 0) };
}

/** Apply a preview at a start row as one undoable replace. */
export function applyPaste(
  lines: readonly JournalLine[],
  startRow: number,
  preview: PastePreview,
  newId: () => string,
): JournalLine[] {
  const result = lines.map((l) => ({ ...l }));
  preview.rows.forEach((row, i) => {
    const amountMinor = row.debit !== 0n ? row.debit : -row.credit;
    const line: JournalLine = {
      id: result[startRow + i]?.id ?? newId(),
      account: row.account,
      description: row.description,
      taxCode: row.taxCode || undefined,
      amountMinor,
    };
    if (startRow + i < result.length) result[startRow + i] = line;
    else result.push(line);
  });
  return result;
}
