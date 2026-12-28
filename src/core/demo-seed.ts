// SPDX-License-Identifier: Apache-2.0
export const DEMO_CONTACTS = ["Acme Design Co", "City Supplies", "Northwind Traders"];
export const DEMO_CONTACT_DETAILS: Record<string, { kind: string }> = {
  "Acme Design Co": { kind: "customer" },
  "City Supplies": { kind: "supplier" },
  "Northwind Traders": { kind: "both" },
};
export const DEMO_ENTRIES: { description: string; lines: [string, bigint, string?, boolean?][] }[] = [
  { description: "Owner capital introduced", lines: [["1010 Bank — Main", 50000000n], ["3000 Owner equity", -50000000n]] },
  { description: "Office rent", lines: [["5000 Rent", 8500000n], ["1010 Bank — Main", -8500000n]] },
  { description: "Consulting sales", lines: [["1010 Bank — Main", 24000000n], ["4000 Sales", -24000000n]] },
  { description: "Salaries paid", lines: [["5100 Salaries", 12000000n], ["1010 Bank — Main", -12000000n]] },
  { description: "Taxable consulting invoice", lines: [["1100 Accounts receivable", 11800000n], ["4000 Sales", -10000000n, "GST18"], ["2100 Tax payable", -1800000n, "GST18", true]] },
];
export const demoBankLines = (date: string, newId: () => string) => [
  { id: newId(), date, description: "Owner capital introduced", amountMinor: 50000000n, matchedEntrySeq: null },
  { id: newId(), date, description: "Consulting sales receipt", amountMinor: 24000000n, matchedEntrySeq: null },
  { id: newId(), date, description: "Office rent payment", amountMinor: -8500000n, matchedEntrySeq: null },
  { id: newId(), date, description: "Salaries paid", amountMinor: -12000000n, matchedEntrySeq: null },
  { id: newId(), date, description: "Unmatched bank fee", amountMinor: -150000n, matchedEntrySeq: null },
];
export const DEMO_ITEMS = [
  { sku: "DEMO-001", name: "Demo widget", quantity: 25, unitCostMinor: 150000n },
  { sku: "DEMO-002", name: "Demo spare part", quantity: 10, unitCostMinor: 500000n },
];
