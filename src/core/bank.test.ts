// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { matchBankLines, parseBankCsv } from "./bank";
import { postEntry } from "./ledger";

let n = 0;
const id = () => `b-${++n}`;

describe("bank import", () => {
  it("parses signed amounts, dmy dates, header, errors", () => {
    const { lines, errors } = parseBankCsv(
      "Date,Description,Amount\n23/12/2026,Client receipt,118000.00\n2026-12-24,Rent,-85000.00\nbad,row,x",
      "PKR", id,
    );
    expect(lines).toHaveLength(2);
    expect(lines[0]?.date).toBe("2026-12-23");
    expect(lines[0]?.amountMinor).toBe(11800000n);
    expect(lines[1]?.amountMinor).toBe(-8500000n);
    expect(errors).toHaveLength(1);
  });
  it("matches posted bank lines once each", async () => {
    const { entry } = await postEntry([], {
      id: "e1", idempotencyKey: "e1", date: "2026-12-23", currency: "PKR",
      lines: [
        { id: "a", account: "1010 Bank — Main", description: "", amountMinor: 11800000n },
        { id: "b", account: "1100 Accounts receivable", description: "", amountMinor: -11800000n },
      ],
    });
    const { lines } = parseBankCsv(
      "2026-12-23,Receipt,118000.00\n2026-12-23,Receipt again,118000.00\n2026-12-24,Unknown,500.00",
      "PKR", id,
    );
    const matched = matchBankLines(lines, [entry], "1010 Bank — Main");
    expect(matched[0]?.matchedEntrySeq).toBe(1);
    expect(matched[1]?.matchedEntrySeq).toBeNull();
    expect(matched[2]?.matchedEntrySeq).toBeNull();
  });
});
