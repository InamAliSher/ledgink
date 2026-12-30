// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { sectionTitle } from "./section-titles";
describe("section titles", () => {
  it("English and Urdu", () => {
    expect(sectionTitle("bank", "en-AU")).toBe("Bank");
    expect(sectionTitle("bank", "ur-PK")).toBe("بینک");
    expect(sectionTitle("unknown", "en-AU")).toBe("unknown");
  });
});
import { quantityMilli } from "./inventory";
import { normaliseDigits, CURRENCY_EXPONENTS } from "./money";
describe("core helpers", () => {
  it("quantity and digits", () => {
    expect(quantityMilli(1.5)).toBe(1500n);
    expect(normaliseDigits("۱۲۳")).toBe("123");
    expect(CURRENCY_EXPONENTS.PKR).toBe(2);
  });
});
