// SPDX-License-Identifier: Apache-2.0
import { foldText, includesFolded } from "./text-fold";
import { parseCsvRows } from "./csv";
export const CHART_TEMPLATES: Record<string, { code: string; name: string }[]> = {
  soleTrader: [
    { code: "1010", name: "Bank — Main" }, { code: "4000", name: "Sales" },
    { code: "5000", name: "Rent" }, { code: "3000", name: "Owner equity" },
  ],
  retail: [
    { code: "1010", name: "Bank — Main" }, { code: "1200", name: "Inventory" },
    { code: "4000", name: "Sales" }, { code: "5150", name: "Cost of goods sold" },
  ],
  services: [
    { code: "1010", name: "Bank — Main" }, { code: "1100", name: "Accounts receivable" },
    { code: "4000", name: "Sales" }, { code: "5100", name: "Salaries" },
  ],
};
export type MigrationSource = "xero" | "qbo" | "zoho" | "wave" | "myob" | "sage" | "tally";
export function migrationPreview(source: MigrationSource, csv: string) {
  const lines = parseCsvRows(csv);
  const header = foldText((lines[0] ?? []).join(" "));
  const known: Record<MigrationSource, string[]> = {
    xero: ["date", "description", "amount"], qbo: ["date", "name", "amount"],
    zoho: ["date", "customer", "total"], wave: ["date", "description", "amount"],
    myob: ["date", "account", "amount"], sage: ["date", "nominal", "amount"],
    tally: ["date", "ledger", "amount"],
  };
  const mapped = known[source].filter((field) => header.includes(foldText(field)));
  return { source, rows: Math.max(0, lines.length - 1), mapped, ready: mapped.length >= 2 };
}
export function payPagePayload(invoice: string, amountMinor: bigint, link: string) {
  const safe = link.startsWith("https://") ? link : "";
  return { invoice, amountMinor: amountMinor.toString(), link: safe,
    qrText: safe ? `${safe}?invoice=${encodeURIComponent(invoice)}&amount=${amountMinor}` : "" };
}
export function cashflowScenarios(openingMinor: bigint, weeklyNetMinor: bigint) {
  return (["base", "upside", "downside"] as const).map((name) => {
    const factor = name === "upside" ? 120n : name === "downside" ? 70n : 100n;
    const weeks = Array.from({ length: 13 }, (_, i) =>
      openingMinor + ((weeklyNetMinor * factor) / 100n) * BigInt(i + 1));
    return { name, weeks, endingMinor: weeks[12] };
  });
}
export interface AiProposal { account: string; reason: string; confidence: number }
export function aiProposeOnly(description: string): AiProposal {
  if (includesFolded(description, "rent")) return { account: "5000 Rent", reason: "word rent", confidence: 0.9 };
  if (includesFolded(description, "salary") || includesFolded(description, "payroll"))
    return { account: "5100 Salaries", reason: "payroll word", confidence: 0.85 };
  return { account: "4000 Sales", reason: "default, review required", confidence: 0.4 };
}
export interface SyncCommand { id: string; device: string; clock: number; kind: string; payload: string }
export function mergeCommands(a: SyncCommand[], b: SyncCommand[]) {
  const byId = new Map<string, SyncCommand>();
  for (const command of [...a, ...b]) if (!byId.has(command.id)) byId.set(command.id, command);
  return [...byId.values()].sort((x, y) => x.clock - y.clock || x.device.localeCompare(y.device));
}
export function timingProxy(lines: number, medianKeyMs: number) {
  return { lines, estimatedSeconds: Math.round((lines * 6 * medianKeyMs) / 1000),
    note: "automated proxy only, human timing still required" };
}
