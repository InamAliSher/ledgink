// SPDX-License-Identifier: Apache-2.0
export interface PaletteCommand { id: string; label: string; hint: string }
export const PALETTE_COMMANDS: PaletteCommand[] = [
  { id: "journal", label: "Journal", hint: "Entry grid" },
  { id: "Documents", label: "Invoices and bills", hint: "Documents" },
  { id: "Bank reconciliation", label: "Bank reconciliation", hint: "Import and match" },
  { id: "Reports", label: "Reports", hint: "Trial balance, P&L" },
  { id: "Inventory", label: "Inventory", hint: "Stock" },
  { id: "Price list", label: "Price list", hint: "Margins" },
  { id: "Barcode SKU search", label: "Barcode search", hint: "Scan SKU" },
  { id: "BAS worksheet (AU)", label: "Tax worksheet", hint: "Country pack" },
  { id: "E-invoice UBL export", label: "UBL e-invoice", hint: "Peppol XML" },
  { id: "Receipt OCR draft", label: "Receipt draft", hint: "Local OCR" },
  { id: "dark", label: "Toggle dark mode", hint: "Theme" },
  { id: "urdu", label: "Toggle Urdu RTL", hint: "Locale" },
];
export function filterCommands(query: string): PaletteCommand[] {
  const q = query.trim().toLowerCase();
  if (!q) return PALETTE_COMMANDS;
  return PALETTE_COMMANDS.filter((c) =>
    c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q));
}
