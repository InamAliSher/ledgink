// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { saftXml } from "./saft";
describe("saft", () => {
  it("master and entries", () => {
    const xml = saftXml([{ code: "1000", name: "Cash", role: "cash" }],
      [{ seq: 1, date: "2026-12-24", lines: [
        { account: "1000 Cash", description: "In", amountMinor: 5000n },
        { account: "4000 Sales", description: "Sale", amountMinor: -5000n }] }] as never,
      "My Books", "PKR");
    expect(xml).toContain("<NumberOfEntries>1</NumberOfEntries>");
    expect(xml).toContain("<DebitAmount><Amount>50.00</Amount>");
    expect(xml).toContain("<CreditAmount><Amount>50.00</Amount>");
  });
});

describe("saft totals and period", () => {
  it("exact totals, record ids and date filter", () => {
    const entry = (seq: number, date: string) => ({ seq, date, lines: [
      { account: "1010 Bank", description: "In", amountMinor: 900719925474099300n, taxCode: "GST" },
      { account: "4000 Sales", description: "Sale", amountMinor: -900719925474099300n },
    ] }) as never;
    const xml = saftXml([], [entry(1, "2026-01-01"), entry(2, "2026-02-01")],
      "My Books", "PKR", "2026-02-01", "2026-02-28");
    expect(xml).toContain("<NumberOfEntries>1</NumberOfEntries>");
    expect(xml).toContain("<TotalDebit>9007199254740993.00</TotalDebit>");
    expect(xml).toContain("<RecordID>2-1</RecordID>");
    expect(xml).toContain("<TaxCode>GST</TaxCode>");
  });
});

describe("saft escaping and inclusive period", () => {
  it("escapes company and account text and includes both boundary dates", () => {
    const entry = (seq: number, date: string) => ({ seq, date, lines: [
      { account: "1010 Bank & Co", description: "A < B", amountMinor: 100n },
      { account: "4000 Sales", description: "Sale", amountMinor: -100n },
    ] }) as never;
    const xml = saftXml(
      [{ code: "1010", name: "Bank & <Co>", role: "cash" }],
      [entry(1, "2026-01-01"), entry(2, "2026-01-31"), entry(3, "2026-02-01")],
      "A & B <Books>", "PKR", "2026-01-01", "2026-01-31",
    );
    expect(xml).toContain("<NumberOfEntries>2</NumberOfEntries>");
    expect(xml).toContain("A &amp; B &lt;Books&gt;");
    expect(xml).toContain("Bank &amp; &lt;Co&gt;");
    expect(xml).toContain("A &lt; B");
    expect(xml).not.toContain("<TransactionID>3</TransactionID>");
  });
});
