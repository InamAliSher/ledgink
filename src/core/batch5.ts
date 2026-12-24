// SPDX-License-Identifier: Apache-2.0
export function reconciliationReport(statementMinor: bigint, ledgerMinor: bigint, unmatched: number) {
  return { differenceMinor: statementMinor - ledgerMinor, unmatched,
    reconciled: statementMinor === ledgerMinor && unmatched === 0 };
}
export function agedDrill(rows: { contact: string; days: number; amountMinor: bigint }[]) {
  return rows.map((row) => ({ ...row,
    bucket: row.days <= 30 ? "0-30" : row.days <= 60 ? "31-60" : "60+" }));
}
export function budgetChart(budgetMinor: bigint, actualMinor: bigint) {
  const varianceMinor = actualMinor - budgetMinor;
  return { budgetMinor, actualMinor, varianceMinor,
    barPercent: budgetMinor === 0n ? 0 : Number((actualMinor * 100n) / budgetMinor) };
}
export function projectProfit(revenueMinor: bigint, costMinor: bigint) {
  return { profitMinor: revenueMinor - costMinor,
    marginPercent: revenueMinor === 0n ? 0 : Number(((revenueMinor - costMinor) * 100n) / revenueMinor) };
}
export function depreciationSchedule(costMinor: bigint, months: number) {
  const monthlyMinor = months > 0 ? costMinor / BigInt(months) : 0n;
  return Array.from({ length: months }, (_, i) => ({
    month: i + 1, monthlyMinor, bookMinor: costMinor - monthlyMinor * BigInt(i + 1) }));
}
export function loanChart(principalMinor: bigint, months: number) {
  const monthlyMinor = months > 0 ? principalMinor / BigInt(months) : 0n;
  return Array.from({ length: months }, (_, i) => ({
    month: i + 1, balanceMinor: principalMinor - monthlyMinor * BigInt(i + 1) }));
}
export function taxDrill(rows: { code: string; taxMinor: bigint }[], code: string) {
  return rows.filter((row) => row.code === code);
}
export const YEAR_END_WIZARD = ["Review trial balance", "Post adjustments", "Close income/expense", "Lock period"];
export const OPENING_WIZARD = ["Enter bank", "Enter receivables", "Enter payables", "Difference to retained earnings"];
