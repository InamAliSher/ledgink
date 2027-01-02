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

describe("withholding box", () => {
  it("counts 2120 withholding payable lines", () => {
    const entries = [{ date: "2026-12-01", lines: [
      { account: "2120 Withholding tax payable", description: "WHT", amountMinor: -4500n },
    ] }] as never[];
    expect(taxBoxes(entries as never, ["WHT"]).withholdingMinor).toBe(4500n);
  });
});

describe("tax box reversals", () => {
  const sale = { seq: 1, date: "2026-12-01", reversesSeq: null, lines: [
    { account: "1100 Accounts receivable", description: "", amountMinor: 110000n },
    { account: "4000 Sales", description: "", amountMinor: -100000n, taxCode: "GST" },
    { account: "2100 Tax payable", description: "GST", amountMinor: -10000n, isTaxLine: true },
  ] } as never;
  const reversal = { seq: 2, date: "2026-12-02", reversesSeq: 1, lines: [
    { account: "1100 Accounts receivable", description: "", amountMinor: -110000n },
    { account: "4000 Sales", description: "", amountMinor: 100000n, taxCode: "GST" },
    { account: "2100 Tax payable", description: "GST", amountMinor: 10000n, isTaxLine: true },
  ] } as never;
  it("a reversed sale nets sales and output tax to zero, not into purchases/input", () => {
    const boxes = taxBoxes([sale, reversal], ["GST"]);
    expect(boxes.salesNetMinor).toBe(0n);
    expect(boxes.purchasesNetMinor).toBe(0n);
    expect(boxes.outputTaxMinor).toBe(0n);
    expect(boxes.inputTaxMinor).toBe(0n);
  });
  it("a credit note nets against sales when the chart is known", () => {
    const accounts = [
      { code: "4000", name: "Sales", role: "revenue" },
      { code: "2100", name: "Tax payable", role: "tax_payable" },
    ] as never[];
    const boxes = taxBoxes([sale, { ...(reversal as object), reversesSeq: null } as never], ["GST"], "", "", accounts);
    expect(boxes.salesNetMinor).toBe(0n);
    expect(boxes.outputTaxMinor).toBe(0n);
    expect(boxes.purchasesNetMinor).toBe(0n);
  });
  it("reversed payroll nets wages and withholding down", () => {
    const pay = { date: "2026-12-01", reversesSeq: null, lines: [
      { account: "5100 Salaries", description: "Payroll", amountMinor: 50000n },
      { account: "2120 Withholding tax payable", description: "PAYG withholding", amountMinor: -8000n },
    ] } as never;
    const undo = { date: "2026-12-02", reversesSeq: 1, lines: [
      { account: "5100 Salaries", description: "Payroll", amountMinor: -50000n },
      { account: "2120 Withholding tax payable", description: "PAYG withholding", amountMinor: 8000n },
    ] } as never;
    const boxes = taxBoxes([pay, undo], ["GST"]);
    expect(boxes.wagesMinor).toBe(0n);
    expect(boxes.withholdingMinor).toBe(0n);
  });
});
