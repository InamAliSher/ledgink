// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parseReceiptText } from "./receipt";
describe("receipt", () => {
  it("vendor date total from OCR text", () => {
    const draft = parseReceiptText("City Supplies\n24/12/2026\nPaper 1,000.00\nTOTAL 1,180.00");
    expect(draft).toEqual({ vendor: "City Supplies", date: "2026-12-24", total: "1180.00" });
  });
});

describe("receipt guards", () => {
  it("skips headings, subtotal and impossible dates", () => {
    expect(parseReceiptText("Tax Invoice\nCity Supplies\n31/02/2026\nSubtotal 1,000.00\nTax 180.00\nGrand total 1,180.00"))
      .toEqual({ vendor: "City Supplies", date: "", total: "1180.00" });
  });
});

describe("receipt supplier label", () => {
  it("reads labelled supplier over heading", () => {
    expect(parseReceiptText("Tax Invoice\nSupplier: City Supplies\nDate: 2026-12-24\nGrand total 1,180.00").vendor)
      .toBe("City Supplies");
  });
});
