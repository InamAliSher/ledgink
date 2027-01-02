// SPDX-License-Identifier: Apache-2.0
import { detectCsvDelimiter, parseCsvRows } from "./csv";
import { foldText } from "./text-fold";
import { truncateText } from "./share-feedback";
import { canonicalDecimal, parseDecimal, parseDecimalRational } from "./decimal";
export const MAX_TIMESHEET_IMPORT_CHARS = 1_000_000;
export const MAX_TIMESHEET_IMPORT_ROWS = 10_000;
export const MAX_TIMESHEET_DESCRIPTION_CHARS = 1_000;
export const MAX_TIMESHEET_ERRORS = 100;
export interface TimesheetRow { description: string; hours: string; rate: string }
export function parseTimesheet(text: string, locale = "en-AU"): { rows: TimesheetRow[]; errors: string[] } {
  const rows: TimesheetRow[] = []; const errors: string[] = [];
  let truncated = text.length > MAX_TIMESHEET_IMPORT_CHARS;
  const input = truncateText(text, MAX_TIMESHEET_IMPORT_CHARS);
  const pushError = (m: string) => { if (errors.length < MAX_TIMESHEET_ERRORS) errors.push(m); else truncated = true; };
  const delimiter = detectCsvDelimiter(input.slice(0, 65_536));
  // A semicolon file carries decimal commas even when the
  // interface language itself uses a decimal point.
  const numberLocale = delimiter === ";" ? "de-DE" : locale;
  const parsedRows = parseCsvRows(input, delimiter, MAX_TIMESHEET_IMPORT_ROWS + 2);
  if (parsedRows.length > MAX_TIMESHEET_IMPORT_ROWS + 1) truncated = true;
  parsedRows.slice(0, MAX_TIMESHEET_IMPORT_ROWS + 1).forEach((cells, i) => {
    if (i === 0 && cells.some((c) => ["description", "hours", "beschreibung", "stunden",
      "descripcion", "horas", "descricao", "heures", "keterangan", "jam", "تفصیل", "گھنٹے",
      "الوصف", "ساعات", "विवरण", "घंटे"].includes(foldText(c)))) return;
    if (cells.length < 3) { pushError(`Row ${i + 1}: needs description, hours, rate`); return; }
    const description = truncateText(cells.slice(0, -2).join(delimiter === "\t" ? ", " : `${delimiter} `), MAX_TIMESHEET_DESCRIPTION_CHARS);
    // Canonicalise at the border: Urdu digits and a decimal comma
    // (quoted in CSV, plain in tab-separated rows) store as the
    // same Latin dot-decimal every other surface reads.
    const hours = canonicalDecimal(cells[cells.length - 2]!, numberLocale);
    const rate = canonicalDecimal(cells[cells.length - 1]!, numberLocale);
    if (!description || !hours || !rate
      || !(parseDecimal(hours)! > 0) || !(parseDecimal(rate)! > 0)) {
      pushError(`Row ${i + 1}: invalid hours or rate`); return;
    }
    rows.push({ description, hours, rate });
  });
  if (truncated) errors.push(
    `Timesheet import stopped at ${MAX_TIMESHEET_IMPORT_ROWS} rows. Split the timesheet and import the rest`);
  return { rows, errors };
}
export function timesheetAmountMinor(hours: string, rateMinor: bigint): bigint {
  const parsed = parseDecimalRational(hours);
  if (!parsed || parsed.num <= 0n || rateMinor <= 0n) throw new Error("Quantity must be a number");
  // Exact rational hours, rounded half-up once at the amount.
  const amount = (parsed.num * rateMinor * 2n + parsed.den) / (parsed.den * 2n);
  if (amount <= 0n) throw new Error("Timesheet amount is less than one minor unit");
  return amount;
}
