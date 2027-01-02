// SPDX-License-Identifier: Apache-2.0
import { numberFormat } from "./intl-cache";
import { localeMeta } from "../i18n/locales";

export type CsvDelimiter = "," | ";" | "\t";
/** A pre-formatted machine number (for example a decimal-comma
 *  amount in a semicolon export). It is emitted exactly as given,
 *  so callers must only wrap values they formatted themselves from
 *  numeric data, never user text. */
export interface CsvRaw { csvRaw: string }
export type CsvValue = string | number | bigint | CsvRaw;
export const csvRaw = (value: string): CsvRaw => ({ csvRaw: value });

/** Decimal-comma locales use the semicolon list separator in
 *  spreadsheet CSV (Excel's regional convention), so amounts can
 *  carry a decimal comma unquoted. Other locales use commas. */
export function csvDelimiterForLocale(locale: string): CsvDelimiter {
  try {
    const sep = numberFormat(localeMeta(locale).intl)
      .formatToParts(1.1).find((p) => p.type === "decimal")?.value;
    return sep === "," ? ";" : ",";
  } catch {
    return ",";
  }
}
export const csvDecimalSeparatorForLocale = (locale: string): string =>
  csvDelimiterForLocale(locale) === ";" ? "," : ".";

/** One CSV cell for every exporter. Text is quoted always and
 *  formula leaders (= + - @ tab CR | %) are neutralised with a
 *  leading apostrophe so spreadsheets never evaluate imported
 *  text. Genuine numbers (number/bigint) and caller-formatted
 *  raw machine numbers stay plain, so a negative amount exports
 *  as -100, never as the neutralised text '-100. */
export function csvCell(v: CsvValue): string {
  if (typeof v === "bigint") return v.toString();
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : '""';
  if (typeof v === "object") return v.csvRaw;
  const safe = /^\s*[=+\-@\t\r|%]/.test(v) ? `'${v}` : v;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** Serialise rows for a locale: delimiter follows the locale's
 *  decimal separator, every cell goes through csvCell. */
export function serializeCsv(rows: readonly (readonly CsvValue[])[], locale = "en-AU"): string {
  const delimiter = csvDelimiterForLocale(locale);
  return rows.map((row) => row.map(csvCell).join(delimiter)).join("\n") + "\n";
}

function parseWithDelimiter(text: string, delimiter: CsvDelimiter, maxRows = Infinity): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let wasQuoted = false;
  let fieldStart = true;
  const pushCell = () => {
    row.push(wasQuoted ? cell : cell.trim());
    cell = ""; wasQuoted = false; fieldStart = true;
  };
  const pushRow = () => {
    pushCell();
    if (row.some((c) => c.trim())) rows.push(row);
    row = [];
  };
  const full = () => rows.length >= maxRows;
  for (let i = 0; i < text.length && !full(); i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && fieldStart && cell.trim() === "") {
      // A quote only opens a quoted field at the start of a field
      // (after optional spaces). A quote inside unquoted text, as
      // in O"Brien or a 5" pipe, is literal text.
      quoted = true; wasQuoted = true; cell = "";
    } else if (ch === delimiter) pushCell();
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      pushRow();
    } else {
      cell += ch;
      if (ch.trim()) fieldStart = false;
    }
  }
  if (!full()) {
    pushCell();
    if (row.some((c) => c.trim())) rows.push(row);
  }
  return rows;
}

/** Adjacent cells that look like one decimal-comma number split
 *  by a comma delimiter ("1.234" + "56"), which penalises the
 *  comma reading of a semicolon file. */
function decimalSplits(rows: string[][]): number {
  let splits = 0;
  for (const row of rows) {
    for (let i = 0; i + 1 < row.length; i++) {
      const left = row[i]!.trim();
      const right = row[i + 1]!.trim();
      if (/(?:^|[;\s])[+-]?\(?\d{1,3}([. ]\d{3})*$/.test(left) && /^\d{1,3}\)?$/.test(right)
        && (left.includes(".") || left.includes(" ") || right.length <= 2)) splits++;
    }
  }
  return splits;
}

function delimiterScore(rows: string[][]): number {
  if (!rows.length) return -Infinity;
  const counts = new Map<number, number>();
  for (const row of rows) counts.set(row.length, (counts.get(row.length) ?? 0) + 1);
  let modal = 1; let modalRows = 0;
  for (const [cols, n] of counts) {
    if (n > modalRows || (n === modalRows && cols > modal)) { modal = cols; modalRows = n; }
  }
  if (modal < 2) return -1;
  const consistency = modalRows / rows.length;
  const firstRowDelimiters = (rows[0]?.length ?? 1) - 1;
  return consistency * 100 + modal * 2 + firstRowDelimiters * 10
    - decimalSplits(rows) * 5;
}

/** Detect the delimiter a spreadsheet actually used: comma,
 *  semicolon (decimal-comma locales) or tab. Detection weighs
 *  column-count consistency, the first row (usually a header,
 *  whose names carry no decimal commas) and decimal-comma
 *  numbers that a comma reading would split in two. */
export function detectCsvDelimiter(text: string): CsvDelimiter {
  const clean = text.replace(/^\uFEFF/, "");
  let best: CsvDelimiter = ",";
  let bestScore = -Infinity;
  for (const candidate of [",", ";", "\t"] as CsvDelimiter[]) {
    const score = delimiterScore(parseWithDelimiter(clean, candidate));
    if (score > bestScore) { bestScore = score; best = candidate; }
  }
  return best;
}

/** RFC 4180 rows with spreadsheet reality: a leading BOM is
 *  stripped, quoted fields may contain the delimiter, quotes and
 *  newlines, quotes inside unquoted text stay literal, and the
 *  delimiter is detected (comma, semicolon or tab) unless given.
 *  Unquoted cells are trimmed; quoted cells keep their spacing. */
export function parseCsvRows(text: string, delimiter?: CsvDelimiter, maxRows = Infinity): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  // Delimiter detection only needs a sample; parsing a capped
  // import must not scan an unbounded paste three extra times.
  const detected = delimiter ?? detectCsvDelimiter(clean.slice(0, 65_536));
  return parseWithDelimiter(clean, detected, maxRows);
}
