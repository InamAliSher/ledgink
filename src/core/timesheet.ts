// SPDX-License-Identifier: Apache-2.0
import { parseCsvRows } from "./csv";
import { canonicalDecimal, parseDecimal, parseDecimalRational } from "./decimal";
export interface TimesheetRow { description: string; hours: string; rate: string }
export function parseTimesheet(text: string, locale = "en-AU"): { rows: TimesheetRow[]; errors: string[] } {
  const rows: TimesheetRow[] = []; const errors: string[] = [];
  parseCsvRows(text).forEach((cells, i) => {
    if (i === 0 && /description|hours/i.test(cells.join(","))) return;
    if (cells.length < 3) { errors.push(`Row ${i + 1}: needs description, hours, rate`); return; }
    const description = cells.slice(0, -2).join(", ");
    // Canonicalise at the border: Urdu digits and a decimal comma
    // (quoted in CSV, plain in tab-separated rows) store as the
    // same Latin dot-decimal every other surface reads.
    const hours = canonicalDecimal(cells[cells.length - 2]!, locale);
    const rate = canonicalDecimal(cells[cells.length - 1]!, locale);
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
  if (!parsed || parsed.num <= 0n) throw new Error("Quantity must be a number");
  // Exact rational hours, rounded half-up once at the amount.
  return (parsed.num * rateMinor * 2n + parsed.den) / (parsed.den * 2n);
}
