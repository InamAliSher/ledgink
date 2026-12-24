// SPDX-License-Identifier: Apache-2.0
export function customReport(rows: { account: string; amountMinor: bigint }[], prefix: string) {
  const picked = rows.filter((row) => row.account.startsWith(prefix));
  return { rows: picked, totalMinor: picked.reduce((n, row) => n + row.amountMinor, 0n) };
}
export function fifoValuation(lots: { qty: number; unitCostMinor: bigint }[], useQty: number) {
  let remaining = useQty; let costMinor = 0n;
  for (const lot of lots) {
    const take = Math.min(remaining, lot.qty);
    costMinor += BigInt(take) * lot.unitCostMinor;
    remaining -= take;
    if (remaining <= 0) break;
  }
  return { costMinor, shortQty: remaining };
}
export function payrollStarter(country: "AU" | "PK", grossMinor: bigint) {
  const taxRate = country === "AU" ? 20n : 10n;
  const taxMinor = (grossMinor * taxRate) / 100n;
  const superMinor = country === "AU" ? (grossMinor * 12n) / 100n : 0n;
  return { grossMinor, taxMinor, superMinor, netMinor: grossMinor - taxMinor,
    note: "starter calculation, not filing advice" };
}
export const TAX_STARTERS = {
  IN: { label: "India GST starter", rate: 18 }, GB: { label: "UK VAT starter", rate: 20 },
  NZ: { label: "NZ GST starter", rate: 15 }, US: { label: "US sales tax starter", rate: 0 },
  CA: { label: "Canada GST starter", rate: 5 },
} as const;
export function validateUbl(xml: string) {
  const problems: string[] = [];
  if (!xml.includes("Invoice")) problems.push("missing Invoice root");
  if (!xml.includes("ID")) problems.push("missing ID");
  if (!xml.includes("PayableAmount")) problems.push("missing PayableAmount");
  return { valid: problems.length === 0, problems };
}
export function virtualWindow<T>(rows: T[], start: number, size: number) {
  return rows.slice(start, start + size);
}
export function recurringDrafts(template: string, months: number) {
  return Array.from({ length: months }, (_, i) => ({ template, monthOffset: i, status: "draft" }));
}
