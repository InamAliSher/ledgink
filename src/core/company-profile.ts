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
  { country: "AE", name: "United Arab Emirates", currency: "AED", taxNumberLabel: "TRN", taxPackLabel: "AE VAT" },
  { country: "SA", name: "Saudi Arabia", currency: "SAR", taxNumberLabel: "VAT number", taxPackLabel: "SA VAT" },
  { country: "MY", name: "Malaysia", currency: "MYR", taxNumberLabel: "SST number", taxPackLabel: "MY SST" },
  { country: "ID", name: "Indonesia", currency: "IDR", taxNumberLabel: "NPWP", taxPackLabel: "ID VAT" },
  { country: "DE", name: "Germany", currency: "EUR", taxNumberLabel: "USt-IdNr", taxPackLabel: "DE VAT" },
  { country: "FR", name: "France", currency: "EUR", taxNumberLabel: "TVA number", taxPackLabel: "FR VAT" },
  { country: "ES", name: "Spain", currency: "EUR", taxNumberLabel: "NIF", taxPackLabel: "ES VAT" },
  { country: "CA", name: "Canada", currency: "CAD", taxNumberLabel: "Business number", taxPackLabel: "CA GST" },
  { country: "US", name: "United States", currency: "USD", taxNumberLabel: "EIN", taxPackLabel: "US sales tax" },
  { country: "BR", name: "Brazil", currency: "BRL", taxNumberLabel: "CNPJ", taxPackLabel: "BR taxes" },
];
export const countryMeta = (country: string): CountryMeta =>
  COUNTRY_META.find((c) => c.country === country) ?? COUNTRY_META[1]!;
export const emptyProfile = (name = ""): CompanyProfile =>
  ({ name, address: "", phone: "", email: "", taxNumber: "" });
export const MAX_PROFILE_FIELD_CHARS = 500;
export const MAX_LOGO_DATA_URL_CHARS = 300_000;
export const LOGO_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"] as const;
export function sanitizeProfile(raw: unknown, fallbackName = ""): CompanyProfile {
  const r = (raw ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => typeof v === "string" ? v.slice(0, MAX_PROFILE_FIELD_CHARS) : "";
  const logo = typeof r.logoDataUrl === "string"
    && /^data:image\/(png|jpeg|webp|svg\+xml);base64,/.test(r.logoDataUrl)
    && r.logoDataUrl.length < MAX_LOGO_DATA_URL_CHARS ? r.logoDataUrl : undefined;
  return {
    name: str(r.name) || fallbackName, logoDataUrl: logo,
    address: str(r.address), phone: str(r.phone),
    email: str(r.email), taxNumber: str(r.taxNumber),
  };
}
/** Currency/tax jurisdiction may change only before the first posting. */
export const jurisdictionLocked = (postedEntries: number) => postedEntries > 0;
