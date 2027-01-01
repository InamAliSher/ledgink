// SPDX-License-Identifier: Apache-2.0
// Tax as data: country packs are versioned bundles, zero country code in
// core. Rounding is half-up at group level (pack carries the mode).
// Zero-rated, exempt and out-of-scope stay distinct codes, never merged.
import type { JournalLine } from "./journal";

interface TaxComponent {
  name: string;
  rateBps: number; // basis points, 1000 = 10%
  account: string; // output tax account
  inputAccount?: string | undefined; // input tax account, defaults 2110
}
interface TaxCode {
  code: string;
  label: string;
  kind: "standard" | "zero" | "exempt" | "out_of_scope" | "reverse_charge" | "withholding";
  inclusive: boolean; // line amount already includes tax
  components: TaxComponent[];
}
export interface CountryPack {
  country: string;
  version: string;
  rounding: "half_up";
  codes: TaxCode[];
}

export const COUNTRY_PACKS: CountryPack[] = [
  {
    country: "AU", version: "2026.1", rounding: "half_up",
    codes: [
      { code: "GST", label: "GST 10%", kind: "standard", inclusive: false,
        components: [{ name: "GST", rateBps: 1000, account: "2100 Tax payable" }] },
      { code: "GST-INC", label: "GST 10% incl.", kind: "standard", inclusive: true,
        components: [{ name: "GST", rateBps: 1000, account: "2100 Tax payable" }] },
      { code: "FRE", label: "GST-free", kind: "zero", inclusive: false, components: [] },
      { code: "EXP", label: "Export", kind: "out_of_scope", inclusive: false, components: [] },
    ],
  },
  {
    country: "PK", version: "2026.1", rounding: "half_up",
    codes: [
      { code: "GST18", label: "Sales tax 18%", kind: "standard", inclusive: false,
        components: [{ name: "Sales tax", rateBps: 1800, account: "2100 Tax payable" }] },
      { code: "GST18-INC", label: "Sales tax 18% incl.", kind: "standard", inclusive: true,
        components: [{ name: "Sales tax", rateBps: 1800, account: "2100 Tax payable" }] },
      { code: "ZERO", label: "Zero-rated", kind: "zero", inclusive: false, components: [] },
      { code: "EXEMPT", label: "Exempt", kind: "exempt", inclusive: false, components: [] },
      { code: "WHT", label: "Withholding tax (check rate)", kind: "withholding", inclusive: false,
        components: [{ name: "WHT", rateBps: 450, account: "2120 Withholding tax payable", inputAccount: "2120 Withholding tax payable" }] },
    ],
  },
  {
    country: "NZ", version: "2026.1", rounding: "half_up",
    codes: [
      { code: "GST15", label: "GST 15%", kind: "standard", inclusive: false,
        components: [{ name: "GST", rateBps: 1500, account: "2100 Tax payable" }] },
      { code: "GST15-INC", label: "GST 15% incl.", kind: "standard", inclusive: true,
        components: [{ name: "GST", rateBps: 1500, account: "2100 Tax payable" }] },
      { code: "ZERO", label: "Zero-rated", kind: "zero", inclusive: false, components: [] },
      { code: "EXEMPT", label: "Exempt", kind: "exempt", inclusive: false, components: [] },
    ],
  },
  {
    country: "GB", version: "2026.1", rounding: "half_up",
    codes: [
      { code: "VAT20", label: "VAT 20%", kind: "standard", inclusive: false,
        components: [{ name: "VAT", rateBps: 2000, account: "2100 Tax payable" }] },
      { code: "VAT5", label: "VAT 5%", kind: "standard", inclusive: false,
        components: [{ name: "VAT", rateBps: 500, account: "2100 Tax payable" }] },
      { code: "ZERO", label: "Zero-rated", kind: "zero", inclusive: false, components: [] },
      { code: "EXEMPT", label: "Exempt", kind: "exempt", inclusive: false, components: [] },
      { code: "RC", label: "Reverse charge", kind: "reverse_charge", inclusive: false,
        components: [{ name: "VAT RC", rateBps: 2000, account: "2100 Tax payable" }] },
    ],
  },
  {
    country: "IN", version: "2026.1", rounding: "half_up",
    codes: [
      // Parallel components: CGST + SGST each half of 18%.
      { code: "GST18", label: "GST 18% (CGST+SGST)", kind: "standard", inclusive: false,
        components: [
          { name: "CGST", rateBps: 900, account: "2100 Tax payable" },
          { name: "SGST", rateBps: 900, account: "2100 Tax payable" },
        ] },
      { code: "ZERO", label: "Zero-rated", kind: "zero", inclusive: false, components: [] },
      { code: "EXEMPT", label: "Exempt", kind: "exempt", inclusive: false, components: [] },
      { code: "TDS", label: "TDS withholding (check rate)", kind: "withholding", inclusive: false,
        components: [{ name: "TDS", rateBps: 200, account: "2120 Withholding tax payable", inputAccount: "2120 Withholding tax payable" }] },
    ],
  },
];
const vatPack = (country: string, name: string, rateBps: number, extraCodes: TaxCode[] = []): CountryPack => ({
  country, version: "2026.1", rounding: "half_up",
  codes: [
    { code: "STD", label: `${name} ${rateBps / 100}%`, kind: "standard", inclusive: false,
      components: [{ name, rateBps, account: "2100 Tax payable" }] },
    { code: "STD-INC", label: `${name} ${rateBps / 100}% incl.`, kind: "standard", inclusive: true,
      components: [{ name, rateBps, account: "2100 Tax payable" }] },
    { code: "ZERO", label: "Zero-rated", kind: "zero", inclusive: false, components: [] },
    { code: "EXEMPT", label: "Exempt", kind: "exempt", inclusive: false, components: [] },
    ...extraCodes,
  ],
});
COUNTRY_PACKS.push(
  vatPack("AE", "VAT", 500),
  vatPack("SA", "VAT", 1500),
  vatPack("MY", "SST", 800),
  vatPack("ID", "VAT", 1100),
  vatPack("DE", "VAT", 1900, [{ code: "VAT7", label: "VAT 7%", kind: "standard", inclusive: false,
    components: [{ name: "VAT", rateBps: 700, account: "2100 Tax payable" }] }]),
  vatPack("FR", "VAT", 2000, [{ code: "VAT10", label: "VAT 10%", kind: "standard", inclusive: false,
    components: [{ name: "VAT", rateBps: 1000, account: "2100 Tax payable" }] }]),
  vatPack("ES", "VAT", 2100, [{ code: "VAT10", label: "VAT 10%", kind: "standard", inclusive: false,
    components: [{ name: "VAT", rateBps: 1000, account: "2100 Tax payable" }] }]),
  vatPack("CA", "GST", 500),
  { country: "US", version: "2026.1", rounding: "half_up", codes: [
    { code: "NONE", label: "No sales tax", kind: "out_of_scope", inclusive: false, components: [] },
    { code: "SALES", label: "Sales tax (set local rate)", kind: "standard", inclusive: false,
      components: [{ name: "Sales tax", rateBps: 0, account: "2100 Tax payable" }] },
  ] },
  { country: "BR", version: "2026.1", rounding: "half_up", codes: [
    { code: "NONE", label: "No tax on this line", kind: "out_of_scope", inclusive: false, components: [] },
  ] },
);


export const packFor = (country: string): CountryPack =>
  COUNTRY_PACKS.find((p) => p.country === country) ?? COUNTRY_PACKS[0]!;

/** Half-up division for possibly-negative bigint numerator. */
export function divHalfUp(numerator: bigint, denominator: bigint): bigint {
  const sign = numerator < 0n ? -1n : 1n;
  const abs = numerator < 0n ? -numerator : numerator;
  return sign * ((abs * 2n + denominator) / (denominator * 2n));
}

export interface TaxLineDraft {
  account: string;
  description: string;
  amountMinor: bigint;
  taxCode: string;
}

/**
 * Group lines by tax code, compute tax per component at group level.
 * Exclusive: tax = net * rate. Inclusive: tax = gross * rate / (1 + rate).
 * Sign follows the source lines, so a sale credits tax payable and a
 * purchase debits it. Reverse charge emits a self-cancelling pair.
 */
export function computeTaxLines(
  lines: readonly JournalLine[],
  pack: CountryPack,
): { drafts: TaxLineDraft[]; unknownCodes: string[] } {
  const groups = new Map<string, bigint>();
  const unknownCodes: string[] = [];
  for (const line of lines) {
    if (!line.taxCode || line.isTaxLine) continue;
    const code = pack.codes.find((c) => c.code === line.taxCode);
    if (!code) { unknownCodes.push(line.taxCode); continue; }
    groups.set(code.code, (groups.get(code.code) ?? 0n) + line.amountMinor);
  }
  const drafts: TaxLineDraft[] = [];
  for (const [codeName, base] of groups) {
    const code = pack.codes.find((c) => c.code === codeName)!;
    for (const component of code.components) {
      const rate = BigInt(component.rateBps);
      const tax = code.inclusive
        ? divHalfUp(base * rate, 10_000n + rate)
        : divHalfUp(base * rate, 10_000n);
      if (tax === 0n) continue;
      drafts.push({
        account: tax > 0n ? (component.inputAccount ?? "2110 Tax receivable") : component.account,
        description: `${component.name} ${tax > 0n ? "input" : "output"} on ${code.label} (${pack.country} pack ${pack.version})`,
        amountMinor: tax,
        taxCode: code.code,
      });
      if (code.kind === "reverse_charge") {
        drafts.push({
          account: component.account,
          description: `${component.name} reverse-charge offset (${pack.country} pack ${pack.version})`,
          amountMinor: -tax,
          taxCode: code.code,
        });
      }
    }
  }
  return { drafts, unknownCodes: [...new Set(unknownCodes)] };
}
