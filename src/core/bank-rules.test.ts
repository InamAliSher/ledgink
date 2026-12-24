// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { suggestAccount } from "./bank-rules";
describe("bank rules", () => {
  it("first matching rule wins, case-insensitive", () => {
    const line = { description: "RENT PAYMENT DEC", matchedEntrySeq: null } as never;
    expect(suggestAccount(line, [
      { id: "1", contains: "rent", account: "5000 Rent" },
      { id: "2", contains: "payment", account: "5100 Salaries" },
    ])).toBe("5000 Rent");
    expect(suggestAccount(line, [])).toBeNull();
  });
});
