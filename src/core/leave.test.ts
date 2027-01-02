// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { accrue, leaveRemaining, takeLeave } from "./leave";
describe("leave", () => {
  it("accrue, take, refuse overdraw", () => {
    let b = { employee: "Ali", type: "Annual", accruedHours: 76, takenHours: 0 };
    b = takeLeave(accrue(b, 7.6), 38);
    expect(leaveRemaining(b)).toBe(45.6);
    expect(() => takeLeave(b, 100)).toThrow();
  });
});

describe("leave border", () => {
  it("refuses corrupt balances and over-precise hours", () => {
    const b = { employee: "Ali", type: "Annual", accruedHours: 10, takenHours: 0 };
    expect(() => accrue({ ...b, accruedHours: -1 }, 1)).toThrow(/invalid/);
    expect(() => takeLeave({ ...b, takenHours: 11 }, 1)).toThrow(/invalid/);
    expect(() => accrue({ ...b, accruedHours: Number.NaN }, 1)).toThrow(/invalid/);
    expect(() => accrue(b, 1.234)).toThrow(/positive/);
    expect(() => takeLeave(b, 0)).toThrow();
    expect(leaveRemaining(accrue(b, 0.1))).toBe(10.1);
  });
});
