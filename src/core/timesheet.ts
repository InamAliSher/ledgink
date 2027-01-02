// SPDX-License-Identifier: Apache-2.0
import { detectCsvDelimiter, parseCsvRows } from "./csv";
import { foldText } from "./text-fold";
import { canonicalDecimal, parseDecimal, parseDecimalRational } from "./decimal";
export interface TimesheetRow { description: string; hours: string; rate: string }
export function parseTimesheet(text: string, locale = "en-AU"): { rows: TimesheetRow[]; errors: string[] } {
  const rows: TimesheetRow[] = []; const errors: string[] = [];
  const delimiter = detectCsvDelimiter(text);
  // A semicolon file carries decimal commas even when the
  // interface language itself uses a decimal point.
  const numberLocale = delimiter === ";" ? "de-DE" : locale;
  parseCsvRows(text, delimiter).forEach((cells, i) => {
    if (i === 0 && cells.some((c) => ["description", "hours", "beschreibung", "stunden",
      "descripcion", "horas", "descricao", "heures", "keterangan", "jam", "تفصیل", "گھنٹے",
      "الوصف", "ساعات", "विवरण", "घंटे"].includes(foldText(c)))) return;
    if (cells.length < 3) { errors.push(`Row ${i + 1}: needs description, hours, rate`); return; }
    const description = cells.slice(0, -2).join(delimiter === "\t" ? ", " : `${delimiter} `);
    // Canonicalise at the border: Urdu digits and a decimal comma
    // (quoted in CSV, plain in tab-separated rows) store as the
    // same Latin dot-decimal every other surface reads.
    const hours = canonicalDecimal(cells[cells.length - 2]!, numberLocale);
    const rate = canonicalDecimal(cells[cells.length - 1]!, numberLocale);
    if (!description || !hours || !rate
      || !(parseDecimal(hours)! > 0) || !(parseDecimal(rate)! > 0)) {
      errors.push(`Row ${i + 1}: invalid hours or rate`); return;
    }
    rows.push({ description, hours, rate });
  });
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
