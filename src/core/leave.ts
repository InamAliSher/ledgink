// SPDX-License-Identifier: Apache-2.0
export interface LeaveBalance { employee: string; type: string; accruedHours: number; takenHours: number }
export const leaveRemaining = (b: LeaveBalance) => Math.round((b.accruedHours - b.takenHours) * 100) / 100;
export function accrue(b: LeaveBalance, hours: number): LeaveBalance {
  if (!Number.isFinite(hours) || !(hours > 0)) throw new Error("Accrual hours must be positive");
  return { ...b, accruedHours: b.accruedHours + hours };
}
export function takeLeave(b: LeaveBalance, hours: number): LeaveBalance {
  if (!Number.isFinite(hours) || !(hours > 0)) throw new Error("Leave hours must be positive");
  if (hours > leaveRemaining(b)) throw new Error(`Only ${leaveRemaining(b)} hours available`);
  return { ...b, takenHours: b.takenHours + hours };
}
