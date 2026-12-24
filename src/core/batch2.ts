// SPDX-License-Identifier: Apache-2.0
export function bankMatchScore(line: string, entry: string, amountEqual: boolean) {
  const words = new Set(line.toLowerCase().split(/\W+/).filter(Boolean));
  const hits = entry.toLowerCase().split(/\W+/).filter((w) => words.has(w)).length;
  return (amountEqual ? 60 : 0) + Math.min(40, hits * 10);
}
export function recurringSchedule(startIso: string, count: number) {
  const start = new Date(`${startIso}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(start); date.setUTCMonth(date.getUTCMonth() + i);
    return date.toISOString().slice(0, 10);
  });
}
export const EMAIL_TEMPLATES = {
  reminder: "Hello {name}, invoice {number} is due. Thank you.",
  thanks: "Hello {name}, payment received for {number}. Thank you.",
};
export function fillTemplate(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
}
export type Importer = "myob" | "sage" | "tally";
export function importerPreview(source: Importer, csv: string) {
  const header = (csv.split(/\r?\n/)[0] ?? "").toLowerCase();
  const fields: Record<Importer, string[]> = {
    myob: ["date", "account", "amount"], sage: ["date", "nominal", "amount"],
    tally: ["date", "ledger", "amount"],
  };
  const mapped = fields[source].filter((field) => header.includes(field));
  return { source, mapped, ready: mapped.length >= 2 };
}
export function roundtripXml(xml: string) {
  return xml.includes("Invoice") || xml.includes("AuditFile");
}
export const I18N_STARTERS = {
  ar: { journal: "دفتر اليومية", invoice: "فاتورة", bank: "بنك" },
  hi: { journal: "जर्नल", invoice: "चालान", bank: "बैंक" },
};
export function encryptLogPreview(plain: string, key: string) {
  return [...plain].map((ch, i) =>
    String.fromCharCode(ch.charCodeAt(0) ^ key.charCodeAt(i % key.length))).join("");
}
