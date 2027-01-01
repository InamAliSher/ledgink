// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { LOCALES, isRtlLocale, localeMeta } from "./locales";
import { dictionaryLocales, loadDictionary } from "./dictionaries";
import { makeL } from "./catalog";
import { COUNTRY_PACKS } from "../core/tax";
import { COUNTRY_META } from "../core/company-profile";

describe("global locales and country packs", () => {
  it("registry has RTL and LTR locales with Intl formats", () => {
    expect(LOCALES.length).toBeGreaterThanOrEqual(10);
    expect(isRtlLocale("ar-AE")).toBe(true);
    expect(isRtlLocale("de-DE")).toBe(false);
    expect(new Intl.NumberFormat(localeMeta("de-DE").intl).format(1234.5)).toContain("1");
  });
  it("dictionaries translate core strings and fall back to English", async () => {
    await loadDictionary("es-ES");
    expect(makeL("es-ES")("Invoices")).toBe("Facturas");
    expect(makeL("es-ES")("Untranslated string")).toBe("Untranslated string");
    for (const code of dictionaryLocales) {
      expect(LOCALES.some((l) => l.code === code)).toBe(true);
    }
  });
  it("new country packs compute standard tax", async () => {
    const { packFor, computeTaxLines } = await import("../core/tax");
    for (const country of ["AE", "SA", "DE", "FR", "ES", "CA"]) {
      const pack = packFor(country);
      const { drafts, unknownCodes } = computeTaxLines(
        [{ account: "4000 Sales", description: "Sale", amountMinor: -100_000n, taxCode: "STD" } as never], pack);
      expect(unknownCodes, country).toEqual([]);
      expect(drafts[0]?.amountMinor, country).toBeLessThan(0n);
    }
  });
  it("every country meta has a matching tax pack", () => {
    for (const meta of COUNTRY_META) {
      expect(COUNTRY_PACKS.some((p) => p.country === meta.country), meta.country).toBe(true);
    }
    expect(COUNTRY_META.length).toBeGreaterThanOrEqual(15);
  });
});
