// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { accountFromText, cellTextFor, nextErrorRow, signedAmount } from "./journal-helpers";
import type { JournalLine } from "../../core/journal";

const line = (id: string, amountMinor: bigint): JournalLine =>
  ({ id, account: "1010 Bank", description: "Rent", taxCode: "GST", amountMinor });

describe("journal helpers", () => {
  it("cell text shows money on its own side only", () => {
    expect(cellTextFor(line("a", 1500n), 0, "PKR", "en-AU")).toBe("1010 Bank");
    expect(cellTextFor(line("a", 1500n), 2, "PKR", "en-AU")).toBe("GST");
    expect(cellTextFor(line("a", 1500n), 3, "PKR", "en-AU")).toContain("15");
    expect(cellTextFor(line("a", 1500n), 4, "PKR", "en-AU")).toBe("");
    expect(cellTextFor(line("a", -1500n), 4, "PKR", "en-AU")).toContain("15");
    expect(cellTextFor(line("a", 0n), 3, "PKR", "en-AU")).toBe("");
  });
  it("signed amount flips side on negative typed values", () => {
    expect(signedAmount(500n, 1n)).toBe(500n);
    expect(signedAmount(-500n, 1n)).toBe(-500n);
    expect(signedAmount(500n, -1n)).toBe(-500n);
    expect(signedAmount(-500n, -1n)).toBe(500n);
  });
  it("account from text keeps a typed code, else assigns 9xxx", () => {
    expect(accountFromText("5400 Cash", 3)).toEqual({ code: "5400", name: "Cash", role: "expense" });
    expect(accountFromText("Pettycash", 3).code).toBe("9003");
  });
  it("next error row wraps and ignores unknown ids", () => {
    const lines = [line("a", 1n), line("b", 2n)];
    expect(nextErrorRow(["a", "b"], lines, "a")).toEqual({ row: 1, id: "b" });
    expect(nextErrorRow(["a", "b"], lines, "b")).toEqual({ row: 0, id: "a" });
    expect(nextErrorRow([], lines, "a")).toBeNull();
    expect(nextErrorRow(["zzz"], lines, "a")).toBeNull();
  });
});
