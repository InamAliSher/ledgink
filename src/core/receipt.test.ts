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

describe("receipt OCR proof (synthetic receipts, tesseract.js PSM 6, recorded text)", () => {
  it("clean-pkr: vendor/date/total", () => {
    const draft = parseReceiptText("CITY SUPPLIES\nRawalpindi\n\nDate: 28/12/2026\n\nPaper A4 1,000.00\nGST 18% 180.00\nSUBTOTAL 1,000.00\nTOTAL PKR 1,180.00\nThank you");
    expect(draft.vendor).toBe("CITY SUPPLIES");
    expect(draft.date).toBe("2026-12-28");
    expect(draft.total).toBe("1180.00");
  });
  it("aud-tax: vendor/date/total", () => {
    const draft = parseReceiptText("ACME DESIGN CO\n\nABN 12 345 678 901\n20/12/2026\n\nDesign work 500.00\nGST included 50.00\nTOTAL AUD 550.00");
    expect(draft.vendor).toBe("ACME DESIGN CO");
    expect(draft.date).toBe("2026-12-20");
    expect(draft.total).toBe("550.00");
  });
  it("rotated: vendor/date/total", () => {
    const draft = parseReceiptText("NORTHWIND TRADERS\n15/12/2026\n\nwidgets x10 2,000.00\nTax 340.00\nGRAND TOTAL 2,340.00");
    expect(draft.vendor).toBe("NORTHWIND TRADERS");
    expect(draft.date).toBe("2026-12-15");
    expect(draft.total).toBe("2340.00");
  });
  it("skewed: vendor/date/total", () => {
    const draft = parseReceiptText("METRO CASH AND CARRY\n10/12/2026\n\nGroceries 845.50\nTOTAL 845.50");
    expect(draft.vendor).toBe("METRO CASH AND CARRY");
    expect(draft.date).toBe("2026-12-10");
    expect(draft.total).toBe("845.50");
  });
  it("low-contrast: vendor/date/total", () => {
    const draft = parseReceiptText("STATIONERY HUB\n05/12/2026\n\nPens 320.00\nTOTAL 320.00");
    expect(draft.vendor).toBe("STATIONERY HUB");
    expect(draft.date).toBe("2026-12-05");
    expect(draft.total).toBe("320.00");
  });
  it("urdu-vendor: vendor/date/total", () => {
    const draft = parseReceiptText("AL MADINA STORE\n\nyok! aaall\n\n01/12/2026\n\nItems 760.00\nTOTAL PKR 760.00");
    expect(draft.vendor).toBe("AL MADINA STORE");
    expect(draft.date).toBe("2026-12-01");
    expect(draft.total).toBe("760.00");
  });
  it("subtotal-trap: vendor/date/total", () => {
    const draft = parseReceiptText("OFFICE DEPOT LAHORE\n25/11/2026\n\nChair 4,000.00\nSUBTOTAL 4,000.00\nGST 18% 720.00\nAMOUNT DUE 4,720.00\nCash 5,000.00\nChange 280.00");
    expect(draft.vendor).toBe("OFFICE DEPOT LAHORE");
    expect(draft.date).toBe("2026-11-25");
    expect(draft.total).toBe("4720.00");
  });
  it("iso-date: vendor/date/total", () => {
    const draft = parseReceiptText("TECH PARTS ISLAMABAD\n2026-11-20\n\nSSD 512GB 12,500.00\nTOTAL 12,500.00");
    expect(draft.vendor).toBe("TECH PARTS ISLAMABAD");
    expect(draft.date).toBe("2026-11-20");
    expect(draft.total).toBe("12500.00");
  });
});

describe("receipt OCR confusions", () => {
  it("dotted date, integer total, Rs suffix, T0TAL", () => {
    expect(parseReceiptText("City Supplies\n28.12.2026\nT0TAL Rs 1,180/-"))
      .toEqual({ vendor: "City Supplies", date: "2026-12-28", total: "1180.00" });
  });
  it("thousand-dot total", () => {
    expect(parseReceiptText("Metro\n10/12/2026\nTOTAL 1.180.00").total).toBe("1180.00");
  });
});

describe("receipt localised digits and labels", () => {
  it("Urdu digits, label and total", () => {
    expect(parseReceiptText("رسید\nفراہم کنندہ: سٹی سپلائیز\n۲۸/۱۲/۲۰۲۶\nکل رقم ۱٬۱۸۰٫۰۰"))
      .toEqual({ vendor: "سٹی سپلائیز", date: "2026-12-28", total: "1180.00" });
  });
  it("German label and decimal comma", () => {
    expect(parseReceiptText("Rechnung\nLieferant: Metro GmbH\n10.12.2026\nGesamtbetrag 1.180,00"))
      .toEqual({ vendor: "Metro GmbH", date: "2026-12-10", total: "1180.00" });
  });
  it("Hindi digits and label", () => {
    expect(parseReceiptText("रसीद\nविक्रेता: मेट्रो\n१०/१२/२०२६\nकुल राशि १,१८०.००").total).toBe("1180.00");
  });
});

describe("receipt total and date priority", () => {
  it("grand total survives later total-tax/items/cash lines", () => {
    const draft = parseReceiptText("City Supplies\nCard expiry 31/12/2028\nDate: 24/12/2026\nGrand total 1,180.00\nTotal tax 180.00\nTotal items 3\nCash 2,000.00\nChange 820.00");
    expect(draft).toEqual({ vendor: "City Supplies", date: "2026-12-24", total: "1180.00" });
  });
  it("invalid first date does not hide a later valid date; refund total stays negative", () => {
    expect(parseReceiptText("Metro\n31/02/2026\n24/12/2026\nTOTAL -250.00"))
      .toEqual({ vendor: "Metro", date: "2026-12-24", total: "-250.00" });
  });
});

describe("receipt early-year dates", () => {
  it("0099 is a real year, not 1999", () => {
    expect(parseReceiptText("City Supplies\n15/01/0099\nTOTAL 100.00").date).toBe("0099-01-15");
    expect(parseReceiptText("City Supplies\n31/02/0099\nTOTAL 100.00").date).toBe("");
  });
});

import { MAX_RECEIPT_TEXT_CHARS, MAX_RECEIPT_VENDOR_CHARS } from "./receipt";
describe("receipt caps", () => {
  it("caps parsed text and vendor without losing the total", () => {
    const draft = parseReceiptText(
      `${"V".repeat(1000)}\nTOTAL 10.00\n${"x".repeat(MAX_RECEIPT_TEXT_CHARS)}`);
    expect(draft.vendor).toHaveLength(MAX_RECEIPT_VENDOR_CHARS);
    expect(draft.total).toBe("10.00");
  });
});
