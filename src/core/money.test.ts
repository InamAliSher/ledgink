// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { formatMoney, parseMoney, proofTotals, type CurrencyCode } from "./money";

const ok = (input: string, c: CurrencyCode) => {
  const r = parseMoney(input, c);
  if (!r.ok) throw new Error(r.error);
  return r.amountMinor;
};

describe("parseMoney exactness", () => {
  it("parses plain and grouped amounts", () => {
    expect(ok("1,234.56", "PKR")).toBe(123456n);
    expect(ok("-250", "USD")).toBe(-25000n);
    expect(ok("0.01", "EUR")).toBe(1n);
  });
  it("is exponent-aware: JPY 0, KWD 3, CLF 4", () => {
    expect(ok("500", "JPY")).toBe(500n);
    expect(parseMoney("500.5", "JPY").ok).toBe(false);
    expect(ok("1.234", "KWD")).toBe(1234n);
    expect(ok("1.2345", "CLF")).toBe(12345n);
    expect(parseMoney("1.23456", "CLF").ok).toBe(false);
  });
  it("flags excess precision instead of rounding", () => {
    const r = parseMoney("10.005", "PKR");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Nothing was rounded/);
  });
  it("evaluates expressions exactly, no float", () => {
    expect(ok("120*1.1", "PKR")).toBe(13200n);
    expect(ok("(50+25)/3", "PKR")).toBe(2500n);
    expect(ok("0.1+0.2", "PKR")).toBe(30n);
    expect(parseMoney("10/3", "PKR").ok).toBe(false);
    expect(parseMoney("10/0", "PKR").ok).toBe(false);
  });
  it("normalises Urdu and Arabic-Indic digits and separators", () => {
    expect(ok("۱۲۳۴٫۵۶", "PKR")).toBe(123456n); // Eastern Arabic (Urdu)
    expect(ok("١٬٢٣٤٫٥٦", "PKR")).toBe(123456n); // Arabic-Indic + separators
  });
  it("stays exact beyond 2^53 minor units", () => {
    const big = "9007199254740993.01";
    expect(ok(big, "PKR")).toBe(900719925474099301n);
    expect(formatMoney(900719925474099301n, "PKR", "en")).toBe("9,007,199,254,740,993.01");
  });
  it("rejects junk", () => {
    for (const bad of ["", "abc", "1..2", "(1+2", "1; DROP"]) {
      expect(parseMoney(bad, "PKR").ok, bad).toBe(false);
    }
  });
});

describe("formatMoney + ur-PK smoke", () => {
  it("formats by exponent", () => {
    expect(formatMoney(123456n, "PKR", "en")).toBe("1,234.56");
    expect(formatMoney(-500n, "JPY", "en")).toBe("-500");
    expect(formatMoney(1234n, "KWD", "en")).toBe("1.234");
  });
  it("ur-PK locale is available and groups", () => {
    const text = formatMoney(123456789n, "PKR", "ur-PK");
    expect(text).toContain("1,234,567");
    expect(new Intl.DateTimeFormat("ur-PK", { dateStyle: "medium" }).format(new Date(2026, 11, 23))).toBeTruthy();
  });
});

describe("proofTotals", () => {
  it("separates debit, credit, difference, balanced", () => {
    expect(proofTotals([{ amountMinor: 100n }, { amountMinor: -100n }]))
      .toEqual({ debit: 100n, credit: 100n, difference: 0n, balanced: true });
    expect(proofTotals([{ amountMinor: 100n }]).balanced).toBe(false);
    expect(proofTotals([]).balanced).toBe(false);
  });
});

describe("properties (fast-check)", () => {
  it("format then parse round-trips for every currency", () => {
    fc.assert(fc.property(
      fc.bigInt({ min: -(10n ** 18n), max: 10n ** 18n }),
      fc.constantFrom<CurrencyCode>("JPY", "PKR", "USD", "EUR", "KWD", "CLF"),
      (minor, currency) => {
        expect(ok(formatMoney(minor, currency, "en"), currency)).toBe(minor);
      },
    ));
  });
  it("a journal and its reversal always conserve to zero", () => {
    fc.assert(fc.property(
      fc.array(fc.bigInt({ min: -(10n ** 12n), max: 10n ** 12n }), { maxLength: 50 }),
      (amounts) => {
        const lines = amounts.map((amountMinor) => ({ amountMinor }));
        const reversal = amounts.map((a) => ({ amountMinor: -a }));
        const total = proofTotals([...lines, ...reversal]);
        expect(total.difference).toBe(0n);
        expect(total.debit).toBe(total.credit);
      },
    ));
  });
});
