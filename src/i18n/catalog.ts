// SPDX-License-Identifier: Apache-2.0
import { dateTimeFormat, listFormat, numberFormat } from "../core/intl-cache";
// Message catalog: en-AU source, ur-PK professional loanword register.
// Urdu is in native review; see docs/URDU-GLOSSARY.md. Digits stay Western
// (latn) per CLDR ur-PK; Eastern digits normalise on input in core/money.
export type Locale = string;

export const catalog = {
  "en-AU": {
    tagline: "Double-entry books in permanent ink.",
    journal: "Journal", playground: "Motion playground",
    theme: "Theme", locale: "Locale", density: "Density", motion: "Motion",
    privacy: "Privacy blur", system: "System", light: "Light", dark: "Dark",
    journalEntry: "Journal entry", account: "Account", description: "Description",
    tax: "Tax", debit: "Debit", credit: "Credit", date: "Date",
    currency: "Currency", taxPack: "Tax pack", addLine: "Add line",
    post: "Post entry", newEntry: "New entry", more: "More",
    balanced: "Balanced", unbalanced: "Unbalanced", valid: "Valid",
    draftLocal: "Draft · Local", queued: "Queued · Local outbox",
    postedLocal: "Posted · Local ledger", difference: "Difference",
    invoicesBills: "Invoices and bills", contacts: "Contacts",
    chart: "Chart of accounts", bank: "Bank reconciliation",
    reports: "Reports", trialBalance: "Trial balance",
    profitLoss: "Profit and loss", balanceSheet: "Balance sheet",
    postedEntries: "Posted entries", reverse: "Reverse",
    workQueue: "Work queue", cashAtBank: "Cash at bank",
    netProfit: "Net profit", overdueInvoices: "Overdue invoices",
    billsToPay: "Bills to pay", unmatchedBank: "Unmatched bank lines",
    openingBalances: "Opening balances", inventory: "Inventory",
    payroll: "Payroll import", fixedAssets: "Fixed assets",
    activity: "Activity", templates: "Recurring templates",
    savedLocally: "Saved locally", localAutosave: "Local autosave on",
    deleteRow: "Delete row", edit: "Edit", row: "Row",
    journalLines: "Journal lines", shortcuts: "Keyboard shortcuts",
    urduReview: "Urdu in review",
  },
  "ur-PK": {
    tagline: "ڈبل انٹری کھاتے، مستقل سیاہی میں۔",
    journal: "جرنل", playground: "موشن پلے گراؤنڈ",
    theme: "تھیم", locale: "زبان", density: "کثافت", motion: "موشن",
    privacy: "پرائیویسی دھند", system: "سسٹم", light: "روشن", dark: "تاریک",
    journalEntry: "جرنل اندراج", account: "کھاتہ", description: "تفصیل",
    tax: "ٹیکس", debit: "ڈیبٹ", credit: "کریڈٹ", date: "تاریخ",
    currency: "کرنسی", taxPack: "ٹیکس پیک", addLine: "لائن شامل کریں",
    post: "اندراج پوسٹ کریں", newEntry: "نیا اندراج", more: "مزید",
    balanced: "متوازن", unbalanced: "غیر متوازن", valid: "درست",
    draftLocal: "مسودہ · مقامی", queued: "قطار میں · مقامی آؤٹ باکس",
    postedLocal: "پوسٹ شدہ · مقامی لیجر", difference: "فرق",
    invoicesBills: "انوائس اور بل", contacts: "رابطے",
    chart: "کھاتوں کی فہرست", bank: "بینک ملان",
    reports: "رپورٹس", trialBalance: "ٹرائل بیلنس",
    profitLoss: "نفع و نقصان", balanceSheet: "بیلنس شیٹ",
    postedEntries: "پوسٹ شدہ اندراجات", reverse: "الٹ اندراج",
    workQueue: "کام کی قطار", cashAtBank: "بینک میں نقدی",
    netProfit: "خالص نفع", overdueInvoices: "زائد المیعاد انوائس",
    billsToPay: "قابلِ ادائیگی بل", unmatchedBank: "غیر ملے بینک لائنز",
    openingBalances: "ابتدائی بیلنس", inventory: "انوینٹری",
    payroll: "پے رول درآمد", fixedAssets: "مقررہ اثاثے",
    activity: "سرگرمی", templates: "تکراری ٹیمپلیٹس",
    savedLocally: "مقامی طور پر محفوظ", localAutosave: "مقامی خودکار محفوظ آن",
    deleteRow: "قطار حذف کریں", edit: "ترمیم", row: "قطار",
    journalLines: "جرنل لائنز", shortcuts: "کی بورڈ شارٹ کٹس",
    urduReview: "اردو زیرِ جائزہ",
  },
} as const;

export type MessageKey = keyof (typeof catalog)["en-AU"];
export function t(locale: Locale, key: MessageKey): string {
  const entry = (catalog as Record<string, Record<string, string>>)[locale];
  if (entry?.[key]) return entry[key];
  // Other locales resolve through their on-demand dictionary, keyed
  // by the English source string like every L() string.
  return loadedDictionaries[locale]?.[catalog["en-AU"][key]] ?? catalog["en-AU"][key];
}
/** Pin Western digits for ur-PK display; input normalisation lives in money. */
export function intlLocale(locale: Locale): string {
  return localeMeta(locale).intl;
}

export const panelHeadings: Record<string, string> = {
  "Account ledger": "اکاؤنٹ لیجر", "Aged receivables": "پرانے وصول طلب",
  "Audit export": "آڈٹ برآمد", "Balance sheet": "بیلنس شیٹ",
  "Bank rules": "بینک رولز", "Barcode / SKU search": "بارکوڈ / SKU تلاش",
  "Budgets": "بجٹ", "Cashflow forecast, next 4 weeks": "نقد بہاؤ پیش گوئی، اگلے 4 ہفتے",
  "Categorise suggestion (no AI)": "زمرہ تجویز (بغیر AI)",
  "Chart of accounts": "کھاتوں کی فہرست", "Companies": "کمپنیاں",
  "Contacts": "رابطے", "Demo data": "ڈیمو ڈیٹا",
  "E-invoice UBL export": "ای انوائس UBL برآمد",
  "Employees and payslips": "ملازمین اور پے سلپس",
  "Expense claims": "اخراجات کے دعوے", "FX revaluation": "کرنسی دوبارہ قدر",
  "Fixed assets": "مقررہ اثاثے", "Import chart of accounts": "کھاتوں کی فہرست درآمد",
  "Import from Xero or QuickBooks": "Xero یا QuickBooks سے درآمد",
  "Invoice reminders": "انوائس یاد دہانیاں", "Invoices and bills": "انوائس اور بل",
  "Leave balances": "چھٹی بیلنس", "Loan amortisation": "قرض اقساط",
  "Local role": "مقامی کردار", "Mileage log": "مائلیج لاگ",
  "Opening balances": "ابتدائی بیلنس", "Payment link": "ادائیگی لنک",
  "Payroll journal import": "پے رول جرنل درآمد",
  "Peppol readiness check": "Peppol تیاری جانچ",
  "Posted entries": "پوسٹ شدہ اندراجات", "Price list": "قیمت فہرست",
  "Profit and loss": "نفع و نقصان", "Projects": "پراجیکٹس",
  "Purchase order receiving": "خرید آرڈر وصولی",
  "Receipt draft (local OCR)": "رسید مسودہ (مقامی OCR)",
  "Recurring invoices": "تکراری انوائس", "Report pack": "رپورٹ پیک",
  "SAF-T export": "SAF-T برآمد", "Super guarantee calculator": "سپر گارنٹی کیلکولیٹر",
  "Timesheet to invoice": "ٹائم شیٹ سے انوائس", "Trial balance": "ٹرائل بیلنس",
  "Inventory": "انوینٹری", "Reports": "رپورٹس",
  "Bank reconciliation": "بینک ملان", "Work queue": "کام کی قطار",
};
export function panelTitle(title: string): string {
  const lang = typeof document !== "undefined" ? document.documentElement.lang : "";
  if (lang === "ur-PK") return panelHeadings[title.trim()] ?? title;
  return loadedDictionaries[lang]?.[title.trim()] ?? title;
}

export const urduLoanwords = {
  debit: "ڈیبٹ", credit: "کریڈٹ", journal: "جرنل", ledger: "لیجر",
  invoice: "انوائس", bill: "بل", bank: "بینک", tax: "ٹیکس",
  setup: "سیٹ اپ", migration: "منتقلی", capture: "کیپچر ان باکس",
  cashflow: "کیش فلو", sync: "سنک", proposal: "تجویز",
};

import { urduMessages } from "./messages";
import { loadedDictionaries } from "./dictionaries";
import { localeMeta } from "./locales";
/** L("English source") — Urdu comes from the catalog in messages.ts.
 *  A second argument is accepted only for interpolated strings. */
export const makeL = (locale: string) => (en: string, ur?: string) =>
  locale === "ur-PK" ? (urduMessages[en] ?? ur ?? en)
    : (loadedDictionaries[locale]?.[en] ?? en);

/** Fill {name} placeholders in a translated template string. */
export const fill = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match);

import { messageTemplates } from "./message-templates";
import { includesFolded } from "../core/text-fold";
import { SEED_ACCOUNTS, accountLabel } from "../core/accounts";
/** Display-localise a seed chart account label ("1010 Bank — Main").
 *  Stored identity is never touched: only an exact seed label maps,
 *  so a renamed or renumbered account passes through unchanged. */
export function localiseAccountLabel(locale: string, label: string): string {
  if (!label || locale === "en-AU") return label;
  const hit = SEED_ACCOUNTS.find((a) => accountLabel(a) === label);
  if (!hit) return label;
  const name = makeL(locale)(hit.name);
  return name === hit.name ? label : `${hit.code} ${name}`;
}
const regionNames = new Map<string, Intl.DisplayNames>();
/** Localised country name from CLDR via Intl.DisplayNames, so the
 *  15 country packs name themselves in every interface language
 *  with no dictionary entries to maintain. Falls back to the
 *  English pack name where DisplayNames is unavailable. */
export function localiseCountryName(locale: string, country: string, fallback: string): string {
  try {
    let names = regionNames.get(locale);
    if (!names) {
      names = new Intl.DisplayNames([intlLocale(locale)], { type: "region" });
      regionNames.set(locale, names);
    }
    const name = names.of(country);
    // Unknown region codes echo back unchanged; the pack name wins.
    return name && name !== country ? name : fallback;
  } catch {
    return fallback;
  }
}
const currencyNames = new Map<string, Intl.DisplayNames>();
/** Localised currency name from CLDR ("Pakistani Rupee", "Euro")
 *  via Intl.DisplayNames, so the base-currency picker names each
 *  currency in the interface language with no dictionary entries
 *  to maintain. Unknown codes fall back to the code itself. */
export function localiseCurrencyName(locale: string, code: string): string {
  try {
    let names = currencyNames.get(locale);
    if (!names) {
      names = new Intl.DisplayNames([intlLocale(locale)], { type: "currency" });
      currencyNames.set(locale, names);
    }
    const name = names.of(code);
    return name && name !== code ? name : code;
  } catch {
    return code;
  }
}
/** Picker label: ISO code first (the stored value), then the
 *  localised name, so "PKR" stays recognisable in every language. */
export function currencyLabel(locale: string, code: string): string {
  const name = localiseCurrencyName(locale, code);
  return name === code ? code : `${code} \u00b7 ${name}`;
}
/** Tax-pack and tax-number labels ("PK sales tax", "VAT number")
 *  resolve through the catalog like every other display string;
 *  official acronyms (ABN, GST, VAT) stay unchanged by design. */
export const localiseTaxPackLabel = (locale: string, label: string) => makeL(locale)(label);
export const localiseTaxNumberLabel = (locale: string, label: string) => makeL(locale)(label);

const collators = new Map<string, Intl.Collator>();
/** Locale-aware name ordering (accents and script order follow the
 *  interface language, numbers sort naturally), for contact,
 *  account and country lists. Stored values are never rewritten. */
export function compareDisplayNames(locale: string): (a: string, b: string) => number {
  let collator = collators.get(locale);
  if (!collator) {
    collator = new Intl.Collator(intlLocale(locale), { numeric: true, sensitivity: "base" });
    collators.set(locale, collator);
  }
  return (a, b) => collator.compare(a, b);
}
/** Search matches what the user sees: the stored English source and
 *  its localised display text both count, Unicode-folded (accents,
 *  Arabic-script variants and non-Latin digits included), so
 *  searching the translated account or description on screen
 *  finds the row however it was typed. */
export function matchesLocalisedText(_locale: string, query: string, texts: readonly string[]): boolean {
  return texts.some((text) => includesFolded(text, query));
}
const literalLength = (template: string) =>
  template.replace(/\{value\d*\}/g, "").length;
const templatePatterns = messageTemplates
  .filter((template) => template.includes("{value"))
  .map((template) => ({
    template,
    pattern: new RegExp("^" + template
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\\\{value\d*\\\}/g, "(.+?)") + "$"),
    names: [...template.matchAll(/\{(value\d*)\}/g)].map((m) => m[1]!),
  }))
  // Most literal text first: a generic hole-heavy template such as
  // "{value1} tax {value2} {value3}" must not swallow a specific
  // announcement ("Unknown tax code: X") that it merely resembles.
  .sort((a, b) => literalLength(b.template) - literalLength(a.template)
    || b.template.length - a.template.length);
/** Embedded values that are quantities, not identifiers: leave
 *  hours, exchange rates, mileage and stock deltas format with the
 *  interface locale's decimal separator. Tax-pack versions such as
 *  2026.1 and entry/document numbers are identifiers and stay raw,
 *  so decimal formatting is allowlisted by template and hole. */
const quantityHoles = new Set([
  "Only {value} hours available|value",
  "{value1} {value2}: {value3} hours remaining|value3",
  "FX revaluation @ {value1}, entry #{value2}|value1",
  "FX revaluation {value1} @ {value2}|value2",
  "Mileage {value1}: {value2} {value3} km|value3",
  "Payment {value1} @ {value2}|value2",
  "Stock {value1} {value2}, entry #{value3}|value1",
  "Stock {value1} {value2} (count), entry #{value3}|value1",
  "{value1} ({value2}h @ {value3})|value2",
  "{value1} ({value2}h @ {value3})|value3",
]);
function utcDate(year: number, month: number, day: number): Date {
  // Date.UTC with a year below 100 maps years 0-99 onto 1900-1999; build in a
  // leap year and set the full year so 0099 stays 0099.
  const d = new Date(Date.UTC(2000, month - 1, day));
  d.setUTCFullYear(year);
  return d;
}
function isCalendarDate(year: number, month: number, day: number): boolean {
  const d = utcDate(year, month, day);
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}
function formatEmbeddedValue(locale: string, template: string, name: string, value: string): string {
  const intl = intlLocale(locale);
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (date && isCalendarDate(Number(date[1]), Number(date[2]), Number(date[3]))) {
    return dateTimeFormat(intl, {
      day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
    }).format(utcDate(Number(date[1]), Number(date[2]), Number(date[3])));
  }
  const month = /^(\d{4})-(\d{2})$/.exec(value);
  if (month && Number(month[2]) >= 1 && Number(month[2]) <= 12) {
    return dateTimeFormat(intl, {
      month: "short", year: "numeric", timeZone: "UTC",
    }).format(utcDate(Number(month[1]), Number(month[2]), 1));
  }
  const size = /^(\d+(?:\.\d+)?) (KB|MB)$/.exec(value);
  if (template.startsWith("Attachment too large:") && name === "value2" && size) {
    // Canonical size ("1.5 MB") renders with the interface
    // language's unit name, digits and decimal separator.
    return numberFormat(intl, {
      style: "unit", unit: size[2] === "MB" ? "megabyte" : "kilobyte", unitDisplay: "short",
    }).format(Number(size[1]));
  }
  if (quantityHoles.has(`${template}|${name}`) && /^[+-]?\d+(?:\.\d+)?$/.test(value)) {
    const sign = value.startsWith("+") ? "+" : "";
    // Preserve the stored precision: the default three fraction
    // digits would round an exchange rate such as 0.0066.
    const decimals = value.split(".")[1]?.length ?? 0;
    return sign + numberFormat(intl, {
      maximumFractionDigits: Math.max(3, decimals),
    }).format(Number(value));
  }
  return value;
}
/** Join already-localised message parts with the language's own
 *  list separator (Intl.ListFormat unit style), so an error list
 *  reads "A, B, C" in English and with the Arabic comma in Arabic
 *  instead of a hardcoded "; " everywhere. */
export function joinLocalised(locale: string, parts: readonly string[]): string {
  return listFormat(intlLocale(locale), { style: "long", type: "unit" }).format(parts);
}
/** Localise a list of canonical English errors and join them in the
 *  interface language; the stored/thrown source stays English. */
export function joinMessages(locale: string, messages: readonly string[]): string {
  return joinLocalised(locale, messages.map((m) => localiseMessage(locale, m)));
}
/** Resolve an English announcement or core error message into the
 *  selected language. Exact catalog hit first, then {value} template
 *  match; unknown text (names, numbers) passes through unchanged. */
export function localiseMessage(locale: string, message: string): string {
  if (!message) return message;
  const L = makeL(locale);
  const exact = L(message);
  if (exact !== message) return exact;
  // Compound refusals join independent problems with "; " (posting
  // problems, import row errors). Localise each part on its own so
  // a joined message never falls back to English as a whole; this
  // runs before template matching so a generic template cannot
  // swallow the whole joined string as one value.
  if (message.includes("; ")) {
    return joinLocalised(locale, message.split("; ").map((part) => localiseMessage(locale, part)));
  }
  for (const { template, pattern, names } of templatePatterns) {
    const match = pattern.exec(message);
    if (!match) continue;
    const vars: Record<string, string> = {};
    names.forEach((name, i) => {
      vars[name] = formatEmbeddedValue(locale, template, name,
        localiseAccountLabel(locale, localiseMessage(locale, match[i + 1]!)));
    });
    return fill(L(template), vars);
  }
  return message;
}

/** True when an English message resolves through the catalog:
 *  exact string, {value} template, or a "; "-joined compound whose
 *  every part resolves. */
export function isCataloguedMessage(message: string): boolean {
  if (!message) return false;
  if (message in urduMessages) return true;
  if (message.includes("; ")) {
    return message.split("; ").every((part) => isCataloguedMessage(part));
  }
  // Generic hole-only templates ("{value1}: {value2}") would match
  // any raw error text, so only templates with real literal copy
  // count as catalogued here.
  return templatePatterns.some(({ template, pattern }) =>
    literalLength(template) >= 5 && pattern.test(message));
}
/** Announcement text for a caught error. Catalogued core errors
 *  pass through as English source and localise at render; anything
 *  else (browser, storage or network error text) is replaced by a
 *  catalogued fallback, so raw unlocalised error text never shows. */
export function errorAnnouncement(
  err: unknown,
  fallback = "Something went wrong. Nothing was changed; try again.",
): string {
  const message = err instanceof Error ? err.message : "";
  return isCataloguedMessage(message) ? message : fallback;
}
