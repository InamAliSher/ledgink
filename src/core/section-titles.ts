// SPDX-License-Identifier: Apache-2.0
import { loadedDictionaries } from "../i18n/dictionaries";
export const SECTIONS = [
  "dashboard", "journal", "invoices", "orders", "contacts", "bills",
  "bank", "inventory", "payroll", "assets", "reports", "tax",
  "settings", "accounts",
] as const;
export type Section = (typeof SECTIONS)[number];
export const isSection = (value: string): value is Section =>
  (SECTIONS as readonly string[]).includes(value);
/** Only an exact "#/<section>" hash names a section. Anything else
 *  (unknown names, extra path parts, query text, a bare "#main"
 *  anchor) falls back instead of becoming a phantom section with
 *  no panels. */
export function sectionFromHash(hash: string, fallback: Section = "dashboard"): Section {
  const match = /^#\/([a-z]+)$/.exec(hash);
  return match && isSection(match[1]!) ? match[1]! : fallback;
}
/** The motion playground is its own exact hash, never a substring
 *  match inside some other hash. */
export const isPlaygroundHash = (hash: string) => hash === "#/playground";
export function sectionTitle(section: string, locale: string): string {
  const titles: Record<string, string> = locale === "ur-PK" ? {
    dashboard: "ڈیش بورڈ", journal: "جرنل", invoices: "انوائس",
    orders: "کوٹ اور آرڈر", contacts: "رابطے", bills: "بل",
    bank: "بینک", inventory: "انوینٹری", payroll: "پے رول",
    assets: "اثاثے اور قرضے", reports: "رپورٹس",
    tax: "ٹیکس", settings: "ترتیبات", accounts: "کھاتوں کی فہرست",
  } : {
    dashboard: "Dashboard", journal: "Journal", invoices: "Invoices",
    orders: "Quotes & orders", contacts: "Contacts", bills: "Bills",
    bank: "Bank", inventory: "Inventory", payroll: "Payroll",
    assets: "Assets & loans", reports: "Reports",
    tax: "Tax & e-invoice", settings: "Settings", accounts: "Chart of accounts",
  };
  const english: Record<string, string> = {
    dashboard: "Dashboard", journal: "Journal", invoices: "Invoices",
    orders: "Quotes & orders", contacts: "Contacts", bills: "Bills",
    bank: "Bank", inventory: "Inventory", payroll: "Payroll",
    assets: "Assets & loans", reports: "Reports",
    tax: "Tax & e-invoice", settings: "Settings", accounts: "Chart of accounts",
  };
  return loadedDictionaries[locale]?.[english[section] ?? ""] ?? titles[section] ?? section;
}
