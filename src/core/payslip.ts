// SPDX-License-Identifier: Apache-2.0
export interface Payslip { employee: string; grossMinor: bigint; taxMinor: bigint; superMinor: bigint; netMinor: bigint }
export function makePayslip(employee: string, grossMinor: bigint, taxMinor: bigint, superMinor: bigint): Payslip {
  if (!employee.trim() || grossMinor <= 0n || taxMinor < 0n || taxMinor > grossMinor || superMinor < 0n) {
    throw new Error("Payslip needs employee, positive gross and tax not over gross");
  }
  return { employee: employee.trim(), grossMinor, taxMinor, superMinor, netMinor: grossMinor - taxMinor };
}
