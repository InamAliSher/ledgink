// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { suggestCategory } from "./categorise";
describe("categorise", () => {
  it("learns from posted history only", () => {
    const entries = [
      { lines: [{ account: "5000 Rent", description: "Office rent December", amountMinor: 1n }] },
      { lines: [{ account: "5000 Rent", description: "Office rent January", amountMinor: 1n }] },
      { lines: [{ account: "5200 Utilities", description: "Electricity bill", amountMinor: 1n }] },
    ] as never;
    expect(suggestCategory(entries, "OFFICE RENT FEB")?.account).toBe("5000 Rent");
    expect(suggestCategory(entries, "unknown thing")).toBeNull();
  });
});

describe("categorise confidence", () => {
  it("shows matched words and ignores months", () => {
    const entries = [
      { lines: [{ account: "5000 Rent", description: "Office rent December", amountMinor: 1n }] },
      { lines: [{ account: "5200 Utilities", description: "Office electricity", amountMinor: 1n }] },
    ] as never;
    const suggestion = suggestCategory(entries, "Office rent February");
    expect(suggestion?.account).toBe("5000 Rent");
    expect(suggestion?.matchedWords).toEqual(["office", "rent"]);
    expect(suggestion?.confidence).toBeGreaterThan(50);
  });
});
describe("unicode tokenisation", () => {
  it("matches Urdu and accented words, not ASCII fragments", () => {
    const entries = [
      { lines: [{ account: "5000 Rent", description: "دفتر کرایہ café", amountMinor: 1n }] },
    ] as never;
    const suggestion = suggestCategory(entries, "کرایہ CAFÉ");
    expect(suggestion?.account).toBe("5000 Rent");
    expect(suggestion?.matchedWords).toContain("کرایہ");
  });
});
