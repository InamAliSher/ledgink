// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from "vitest";
import {
  findIdempotentEntry, fxRevaluationKey, legacyFxRevaluationKey,
  legacyPayrollKey, payrollKey,
} from "./idempotency";

describe("bounded idempotency fingerprints", () => {
  it("keys stay bounded however many or long the parts are", async () => {
    const employees = Array.from({ length: 10000 }, (_, i) => `Employee ${i} ${"x".repeat(200)}`);
    const key = await payrollKey("2027-01", employees);
    expect(key).toMatch(/^payroll-[0-9a-f]{32}$/);
    const fx = await fxRevaluationKey("278.5", "2027-01-02",
      Array.from({ length: 10000 }, (_, i) => `doc-${i}-${"y".repeat(100)}`));
    expect(fx).toMatch(/^fx-reval-[0-9a-f]{32}$/);
  });

  it("same parts give the same key, different parts a different key", async () => {
    expect(await payrollKey("2027-01", ["Amina", "Bilal"]))
      .toBe(await payrollKey("2027-01", ["Amina", "Bilal"]));
    expect(await payrollKey("2027-01", ["Amina", "Bilal"]))
      .not.toBe(await payrollKey("2027-01", ["Amina"]));
    // Part boundaries matter: ["ab", "c"] is not ["a", "bc"].
    expect(await payrollKey("2027-01", ["ab", "c"]))
      .not.toBe(await payrollKey("2027-01", ["a", "bc"]));
    expect(await fxRevaluationKey("278.5", "2027-01-02", ["d1"]))
      .not.toBe(await fxRevaluationKey("278.6", "2027-01-02", ["d1"]));
  });

  it("legacy keys reproduce the old unbounded form exactly", () => {
    expect(legacyPayrollKey("2027-01", ["Amina", "Bilal"])).toBe("payroll-2027-01-Amina-Bilal");
    expect(legacyFxRevaluationKey("278.5", "2027-01-02", ["d1", "d2"]))
      .toBe("fx-reval-278.5-2027-01-02-d1-d2");
  });

  it("an entry under the legacy key is still found as the duplicate", async () => {
    const employees = ["Amina", "Bilal"];
    const key = await payrollKey("2027-01", employees);
    const legacy = legacyPayrollKey("2027-01", employees);
    const old = { idempotencyKey: legacy, seq: 7 };
    expect(findIdempotentEntry([old], key, legacy)).toBe(old);
    const current = { idempotencyKey: key, seq: 9 };
    expect(findIdempotentEntry([current], key, legacy)).toBe(current);
    expect(findIdempotentEntry([{ idempotencyKey: "other", seq: 1 }], key, legacy)).toBeUndefined();
  });
});
