// SPDX-License-Identifier: Apache-2.0
export interface LeaveBalance { employee: string; type: string; accruedHours: number; takenHours: number }
const hundredths = (hours: number) => Math.abs(hours * 100 - Math.round(hours * 100)) < 1e-9;
function checkBalance(b: LeaveBalance): void {
  if (!b.employee.trim() || !b.type.trim()
    || !Number.isFinite(b.accruedHours) || !Number.isFinite(b.takenHours)
    || b.accruedHours < 0 || b.takenHours < 0 || b.takenHours > b.accruedHours + 1e-9
    || !hundredths(b.accruedHours) || !hundredths(b.takenHours)) {
    throw new Error("Leave balance is invalid");
  }
}
function checkHours(hours: number): void {
  if (!Number.isFinite(hours) || !(hours > 0) || !hundredths(hours)) {
    throw new Error("Leave hours must be positive");
  }
}
export const leaveRemaining = (b: LeaveBalance) => {
  checkBalance(b);
  return Math.round((b.accruedHours - b.takenHours) * 100) / 100;
};
export function accrue(b: LeaveBalance, hours: number): LeaveBalance {
  checkBalance(b);
  if (!Number.isFinite(hours) || !(hours > 0) || !hundredths(hours)) {
    throw new Error("Accrual hours must be positive");
  }
  return { ...b, accruedHours: Math.round((b.accruedHours + hours) * 100) / 100 };
}
export function takeLeave(b: LeaveBalance, hours: number): LeaveBalance {
  checkBalance(b);
  checkHours(hours);
  if (hours > leaveRemaining(b)) throw new Error(`Only ${leaveRemaining(b)} hours available`);
  return { ...b, takenHours: Math.round((b.takenHours + hours) * 100) / 100 };
}
