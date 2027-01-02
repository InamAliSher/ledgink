// SPDX-License-Identifier: Apache-2.0
import { compareDisplayNames, currencyLabel, fill, localiseCountryName, localiseTaxNumberLabel, localiseTaxPackLabel, makeL } from "../../i18n/catalog";
import { formatUnit } from "../../core/dates";
import { AriaSelect } from "../../ui/AriaSelect";
import { COUNTRY_META, LOGO_MIME_TYPES, MAX_PROFILE_FIELD_CHARS, countryMeta, jurisdictionLocked, sanitizeProfile, type CompanyProfile } from "../../core/company-profile";
import type { CurrencyCode } from "../../core/money";
import { LOCALES } from "../../i18n/locales";

const CURRENCIES = ["PKR", "AUD", "NZD", "GBP", "INR", "USD", "EUR", "JPY", "KWD", "AED", "SAR", "MYR", "IDR", "CAD", "BRL"] as CurrencyCode[];

export function CompanySettingsPanel({ profile, setProfile, country, setCountry, currency, setCurrency, entriesLength, locale, setAnnounce }: {
  profile: CompanyProfile; setProfile: (p: CompanyProfile) => void;
  country: string; setCountry: (c: string) => void;
  currency: CurrencyCode; setCurrency: (c: CurrencyCode) => void;
  entriesLength: number; locale: string; setAnnounce: (m: string) => void;
}) {
  const L = makeL(locale);
  const meta = countryMeta(country);
  const locked = jurisdictionLocked(entriesLength);
  const inputCls = "w-full rounded-md border border-hairline bg-paper px-2 py-1.5 text-sm";
  const field = (label: string, key: keyof CompanyProfile, autoComplete?: string) => (
    <label className="text-xs text-ink-muted">{label}
      <input maxLength={MAX_PROFILE_FIELD_CHARS} aria-label={label} autoComplete={autoComplete} value={String(profile[key] ?? "")}
        onChange={(e) => setProfile({ ...profile, [key]: e.target.value })} className={inputCls} />
    </label>
  );
  const changeCountry = (next: string) => {
    if (locked && next !== country) {
      setAnnounce(L("Country and tax pack are locked after the first posting, so past tax treatment cannot change."));
      return;
    }
    setCountry(next);
    setCurrency(countryMeta(next).currency as CurrencyCode);
    setAnnounce(`${localiseCountryName(locale, next, countryMeta(next).name)} · ${localiseTaxPackLabel(locale, countryMeta(next).taxPackLabel)} · ${currencyLabel(locale, countryMeta(next).currency)}`);
  };
  return (
    <section aria-label={L("Company settings")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{L("Company settings")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Country, base currency, tax pack and language are set once here and apply on every page. They are never chosen per journal entry.")}
      </p>
      <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
        {field(L("Company name"), "name", "organization")}
        <label className="text-xs text-ink-muted">{L("Logo")}
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            {profile.logoDataUrl
              ? <img src={profile.logoDataUrl} alt="" className="h-8 w-auto max-w-24 object-contain" />
              : <span className="text-sm">{L("No logo")}</span>}
            <input aria-label={L("Logo")} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="min-w-0 max-w-full text-xs"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (!(LOGO_MIME_TYPES as readonly string[]).includes(file.type)) { setAnnounce(L("Logo could not be read. Choose a PNG, JPEG, WebP or SVG image.")); return; }
                if (file.size > 200_000) { setAnnounce(fill(L("Logo must be under {size}."), { size: formatUnit(200, "kilobyte", locale) })); return; }
                const reader = new FileReader();
                reader.onerror = () => setAnnounce(L("Logo could not be read. Choose a PNG, JPEG, WebP or SVG image."));
                reader.onabort = () => setAnnounce(L("Logo could not be read. Choose a PNG, JPEG, WebP or SVG image."));
                reader.onload = () => {
                  const next = sanitizeProfile({ ...profile, logoDataUrl: String(reader.result) }, profile.name);
                  if (!next.logoDataUrl) { setAnnounce(L("Logo could not be read. Choose a PNG, JPEG, WebP or SVG image.")); return; }
                  setProfile(next);
                };
                reader.readAsDataURL(file);
              }} />
          </span>
        </label>
        {field(L("Address"), "address", "street-address")}
        {field(L("Phone"), "phone", "tel")}
        {field(L("Email"), "email", "email")}
        {field(`${localiseTaxNumberLabel(locale, meta.taxNumberLabel)} (${localiseCountryName(locale, country, meta.name)})`, "taxNumber")}
        <AriaSelect locale={locale} label={L("Country")} value={country} onChange={changeCountry}
          options={[...COUNTRY_META].sort((a, b) => compareDisplayNames(locale)(localiseCountryName(locale, a.country, a.name), localiseCountryName(locale, b.country, b.name))).map((c) => ({ value: c.country, label: `${localiseCountryName(locale, c.country, c.name)} · ${localiseTaxPackLabel(locale, c.taxPackLabel)}` }))} />
        <AriaSelect locale={locale} label={L("Base currency")} value={currency}
          onChange={(value) => {
            if (locked && value !== currency) {
              setAnnounce(L("Base currency is locked after the first posting, otherwise every balance would be relabelled and rescaled."));
              return;
            }
            setCurrency(value as CurrencyCode);
          }}
          options={CURRENCIES.map((c) => ({ value: c, label: currencyLabel(locale, c) }))} />
        <AriaSelect locale={locale} label={L("Language")} value={locale}
          onChange={(value) => window.dispatchEvent(new CustomEvent("ledgink:locale", { detail: value }))}
          options={LOCALES.map((l) => ({ value: l.code, label: l.label }))} />
      </div>
      <p className="mt-2 text-xs text-ink-muted">
        {locked
          ? L("Country, tax pack and base currency are locked because entries are posted. Start a new company to change jurisdiction.")
          : L("Before the first posting you can still change country; currency and tax pack follow it.")}
        {" "}{L("Interface languages include English, Urdu, Arabic, Hindi, Indonesian, Malay, Spanish, French, German and Portuguese; untranslated strings fall back to English while coverage grows.")}
      </p>
    </section>
  );
}
