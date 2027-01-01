// SPDX-License-Identifier: Apache-2.0
import { loadedDictionaries } from "../i18n/dictionaries";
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
