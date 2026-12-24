// SPDX-License-Identifier: Apache-2.0
export const SAMPLE_COMPANIES = {
  AU: { name: "Sample AU Pty Ltd", currency: "AUD", tax: "GST 10%" },
  PK: { name: "Sample PK Traders", currency: "PKR", tax: "Sales tax 18%" },
  GB: { name: "Sample GB Ltd", currency: "GBP", tax: "VAT 20%" },
} as const;
export const SHORTCUTS = [
  ["Ctrl K", "Command palette"], ["?", "Shortcut help"], ["Alt B", "Balance line"],
  ["Alt T", "Tax lines"], ["Ctrl Enter", "Post journal"], ["F8", "Next error"],
] as const;
export const PALETTE_ACTIONS = [
  "dashboard", "journal", "invoices", "bills", "bank", "reports", "tax", "settings",
] as const;
export function globalSearch(items: { title: string; screen: string }[], query: string) {
  const needle = query.toLowerCase();
  return items.filter((item) => item.title.toLowerCase().includes(needle));
}
export function savedView(name: string, filter: string) {
  return { name, filter, savedAt: "local" };
}
export function bulkAction<T extends { id: string }>(items: T[], ids: string[], action: string) {
  return items.filter((item) => ids.includes(item.id))
    .map((item) => ({ id: item.id, action, done: true }));
}
export const USER_TEST_SCRIPT = [
  "Create invoice", "Post journal", "Import bank line", "Run trial balance",
  "Switch Urdu RTL", "Export backup",
];
