// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { taxBoxes } from "./tax-worksheet";
describe("tax worksheet", () => {
  it("BAS boxes from coded lines", () => {
    const entry = { lines: [
      { account: "1100 Accounts receivable", description: "", amountMinor: 110000n },
      { account: "4000 Sales", description: "", amountMinor: -100000n, taxCode: "GST" },
      { account: "2100 Tax payable", description: "GST", amountMinor: -10000n, isTaxLine: true },
    ] } as never;
    const boxes = taxBoxes([entry], ["GST", "GST-INC", "FRE"]);
    expect(boxes.salesNetMinor).toBe(100000n);
    expect(boxes.outputTaxMinor).toBe(10000n);
    expect(boxes.netTaxMinor).toBe(10000n);
  });
});

describe("vat boxes", () => {
  it("UK VAT output less input", () => {
    const sale = { lines: [
      { account: "4000 Sales", description: "", amountMinor: -100000n, taxCode: "VAT20" },
      { account: "2100 Tax payable", description: "VAT", amountMinor: -20000n, isTaxLine: true },
    ] } as never;
    const buy = { lines: [
      { account: "5000 Rent", description: "", amountMinor: 50000n, taxCode: "VAT20" },
      { account: "2100 Tax payable", description: "VAT", amountMinor: 10000n, isTaxLine: true },
    ] } as never;
    expect(taxBoxes([sale, buy], ["VAT20"]).netTaxMinor).toBe(10000n);
  });
});

describe("fbr summary", () => {
  it("PK output less input at 18 percent lines", () => {
    const sale = { lines: [
      { account: "4000 Sales", description: "", amountMinor: -100000n, taxCode: "GST18" },
      { account: "2100 Tax payable", description: "Sales tax", amountMinor: -18000n, isTaxLine: true },
    ] } as never;
    expect(taxBoxes([sale], ["GST18"]).netTaxMinor).toBe(18000n);
  });
});

describe("tax period", () => {
  it("filters entries by inclusive dates", () => {
    const make = (date: string) => ({ date, lines: [
      { account: "4000 Sales", description: "", amountMinor: -10000n, taxCode: "GST" },
      { account: "2100 Tax payable", description: "GST", amountMinor: -1800n, taxCode: "GST", isTaxLine: true },
    ] }) as never;
    const jan = make("2026-01-15"); const feb = make("2026-02-15");
    expect(taxBoxes([jan, feb], ["GST"], "2026-02-01", "2026-02-28").outputTaxMinor).toBe(1800n);
    expect(taxBoxes([jan, feb], ["GST"]).outputTaxMinor).toBe(3600n);
  });
});
