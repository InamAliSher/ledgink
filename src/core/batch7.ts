// SPDX-License-Identifier: Apache-2.0
export function stocktake(systemQty: number, countedQty: number, unitCostMinor: bigint) {
  const varianceQty = countedQty - systemQty;
  return { varianceQty, varianceMinor: BigInt(varianceQty) * unitCostMinor };
}
export function fulfilment(ordered: number, fulfilled: number) {
  return { remaining: Math.max(0, ordered - fulfilled),
    complete: fulfilled >= ordered, percent: ordered ? Math.round((fulfilled * 100) / ordered) : 100 };
}
export function approveExpense(status: string, decision: "approved" | "rejected") {
  return status === "pending" ? decision : status;
}
export function approveTimesheet(hours: number, decision: "approved" | "rejected") {
  return { hours, status: decision, billable: decision === "approved" };
}
export function leaveBalance(accrued: number, taken: number) {
  return { remaining: accrued - taken, overdrawn: taken > accrued };
}
export function payslipPrint(name: string, grossMinor: bigint, netMinor: bigint) {
  return `Payslip ${name}\nGross ${grossMinor}\nNet ${netMinor}`;
}
