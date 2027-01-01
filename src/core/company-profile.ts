// SPDX-License-Identifier: Apache-2.0
// Company identity and jurisdiction. Country, base currency and tax pack
// are company-level settings: they apply on every page and are never
// chosen per journal entry, so tax treatment cannot drift by screen.
export interface CompanyProfile {
  name: string;
  logoDataUrl?: string | undefined;
  address: string;
  phone: string;
  email: string;
  taxNumber: string;
}
export interface CountryMeta {
  country: string; name: string; currency: string;
  taxNumberLabel: string; taxPackLabel: string;
}
export const COUNTRY_META: CountryMeta[] = [
  { country: "AU", name: "Australia", currency: "AUD", taxNumberLabel: "ABN", taxPackLabel: "AU GST" },
  { country: "PK", name: "Pakistan", currency: "PKR", taxNumberLabel: "NTN", taxPackLabel: "PK sales tax" },
  { country: "NZ", name: "New Zealand", currency: "NZD", taxNumberLabel: "NZBN", taxPackLabel: "NZ GST" },
  { country: "GB", name: "United Kingdom", currency: "GBP", taxNumberLabel: "VAT number", taxPackLabel: "UK VAT" },
  { country: "IN", name: "India", currency: "INR", taxNumberLabel: "GSTIN", taxPackLabel: "IN GST" },
];
export const countryMeta = (country: string): CountryMeta =>
  COUNTRY_META.find((c) => c.country === country) ?? COUNTRY_META[1]!;
export const emptyProfile = (name = ""): CompanyProfile =>
  ({ name, address: "", phone: "", email: "", taxNumber: "" });
export function sanitizeProfile(raw: unknown, fallbackName = ""): CompanyProfile {
  const r = (raw ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => typeof v === "string" ? v.slice(0, 500) : "";
  const logo = typeof r.logoDataUrl === "string"
    && /^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(r.logoDataUrl)
    && r.logoDataUrl.length < 300_000 ? r.logoDataUrl : undefined;
  return {
    name: str(r.name) || fallbackName, logoDataUrl: logo,
    address: str(r.address), phone: str(r.phone),
    email: str(r.email), taxNumber: str(r.taxNumber),
  };
}
/** Currency/tax jurisdiction may change only before the first posting. */
export const jurisdictionLocked = (postedEntries: number) => postedEntries > 0;
