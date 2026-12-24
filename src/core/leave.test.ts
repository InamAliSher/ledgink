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
