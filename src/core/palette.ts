// SPDX-License-Identifier: Apache-2.0
import { foldText, includesFolded } from "./text-fold";
export interface PaletteCommand { id: string; label: string; hint: string }
export const PALETTE_COMMANDS: PaletteCommand[] = [
  { id: "dashboard", label: "Dashboard", hint: "Work queue" },
  { id: "journal", label: "Journal", hint: "Entry grid" },
  { id: "orders", label: "Quotes and orders", hint: "Orders" },
  { id: "contacts", label: "Contacts", hint: "Customers and suppliers" },
  { id: "bills", label: "Bills", hint: "Payables" },
  { id: "payroll", label: "Payroll", hint: "Employees" },
  { id: "assets", label: "Assets and loans", hint: "Depreciation" },
  { id: "settings", label: "Settings", hint: "Backup and sync" },
  { id: "Documents", label: "Invoices and bills", hint: "Documents" },
  { id: "Bank reconciliation", label: "Bank reconciliation", hint: "Import and match" },
  { id: "Reports", label: "Reports", hint: "Trial balance, P&L" },
  { id: "Inventory", label: "Inventory", hint: "Stock" },
  { id: "Price list", label: "Price list", hint: "Margins" },
  { id: "Barcode SKU search", label: "Barcode search", hint: "Scan SKU" },
  { id: "BAS worksheet (AU)", label: "Tax worksheet", hint: "Country pack" },
  { id: "E-invoice UBL export", label: "UBL e-invoice", hint: "Peppol XML" },
  { id: "Receipt OCR draft", label: "Receipt draft", hint: "Local OCR" },
  { id: "invoices", label: "Search invoices", hint: "Entity" },
  { id: "bank", label: "Search bank lines", hint: "Entity" },
  { id: "tax", label: "Search tax codes", hint: "Entity" },
  { id: "dark", label: "Toggle dark mode", hint: "Theme" },
  { id: "urdu", label: "Toggle Urdu RTL", hint: "Locale" },
];
export function filterCommands(query: string, localise: (text: string) => string = (text) => text): PaletteCommand[] {
  if (!foldText(query)) return PALETTE_COMMANDS;
  return PALETTE_COMMANDS.filter((c) =>
    [c.label, c.hint, localise(c.label), localise(c.hint)]
      .some((value) => includesFolded(value, query)));
}
