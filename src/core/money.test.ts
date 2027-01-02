// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { formatMoney, parseMoney, proofTotals, type CurrencyCode } from "./money";
// @ts-expect-error node types are not bundled; vitest runs this in node
import { readdirSync, readFileSync } from "node:fs";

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
  it("reads typed amounts and expressions in the interface locale", () => {
    const minor = (input: string, locale: string) => {
      const r = parseMoney(input, "EUR", locale);
      if (!r.ok) throw new Error(r.error);
      return r.amountMinor;
    };
    // Decimal-comma locales: plain, grouped and expression forms.
    expect(minor("1.234,56", "de-DE")).toBe(123456n);
    expect(minor("120*1,1", "de-DE")).toBe(13200n);
    expect(minor("(50,50+24,50)/3", "fr-FR")).toBe(2500n);
    expect(minor("1 234,56+0,44", "fr-FR")).toBe(123500n);
    expect(minor(",5*2", "es-ES")).toBe(100n);
    // The same comma is grouping in a decimal-point locale, and a
    // lone decimal comma still reads as one there.
    expect(minor("1,234+5", "en-AU")).toBe(123900n);
    expect(minor("12,50*2", "en-AU")).toBe(2500n);
    expect(minor("1,234.56*2", "en-AU")).toBe(246912n);
    // Non-Latin digits inside expressions.
    expect(minor("۱۲۰×۱٫۱", "ur-PK")).toBe(13200n);
    // A malformed token is refused, never silently regrouped.
    expect(parseMoney("1,,2+3", "EUR", "de-DE").ok).toBe(false);
    expect(parseMoney("1,2,3+4", "EUR", "de-DE").ok).toBe(false);
  });
  it("guard: every UI money parse passes the interface locale", () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap((e: { isDirectory(): boolean; name: string }) => e.isDirectory()
        ? walk(`${dir}/${e.name}`)
        : /\.(ts|tsx)$/.test(e.name) && !e.name.endsWith(".test.ts") ? [`${dir}/${e.name}`] : []);
    const offenders: string[] = [];
    let sites = 0;
    for (const file of [...walk("src/features"), ...walk("src/app")]) {
      for (const line of readFileSync(file, "utf8").split("\n")) {
        for (const call of line.matchAll(/parseMoney\(/g)) {
          sites++;
          if (!line.slice(call.index).includes("locale")) offenders.push(`${file}: ${line.trim()}`);
        }
        if (line.includes("previewTotals(") && !line.includes("locale")) {
          offenders.push(`${file}: ${line.trim()}`);
        }
      }
    }
    expect(sites).toBeGreaterThan(20);
    expect(offenders).toEqual([]);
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
