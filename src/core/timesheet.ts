// SPDX-License-Identifier: Apache-2.0
export interface TimesheetRow { description: string; hours: string; rate: string }
export function parseTimesheet(text: string): { rows: TimesheetRow[]; errors: string[] } {
  const rows: TimesheetRow[] = []; const errors: string[] = [];
  text.split(/\r?\n/).filter((r) => r.trim()).forEach((row, i) => {
    const cells = row.split(/[,\t]/).map((c) => c.trim());
    if (i === 0 && /description|hours/i.test(row)) return;
    if (cells.length < 3) { errors.push(`Row ${i + 1}: needs description, hours, rate`); return; }
    const [description, hours, rate] = [cells.slice(0, -2).join(", "), cells[cells.length - 2]!, cells[cells.length - 1]!];
    if (!description || !(Number(hours) > 0) || !(Number(rate) > 0)) {
      errors.push(`Row ${i + 1}: invalid hours or rate`); return;
    }
    rows.push({ description, hours, rate });
  });
  return { rows, errors };
}
export function timesheetAmountMinor(hours: string, rateMinor: bigint): bigint {
  const [whole, frac = ""] = hours.split(".");
  const scaled = BigInt(whole || "0") * 100n + BigInt((frac + "00").slice(0, 2));
  return (scaled * rateMinor + 50n) / 100n;
}
