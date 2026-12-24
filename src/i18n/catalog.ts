// SPDX-License-Identifier: Apache-2.0
// Message catalog: en-AU source, ur-PK professional loanword register.
// Urdu is in native review; see docs/URDU-GLOSSARY.md. Digits stay Western
// (latn) per CLDR ur-PK; Eastern digits normalise on input in core/money.
export type Locale = "en-AU" | "ur-PK";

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
  return catalog[locale][key] ?? catalog["en-AU"][key];
}
/** Pin Western digits for ur-PK display; input normalisation lives in money. */
export function intlLocale(locale: Locale): string {
  return locale === "ur-PK" ? "ur-PK-u-nu-latn" : locale;
}
