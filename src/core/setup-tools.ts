// SPDX-License-Identifier: Apache-2.0
import { foldText, includesFolded } from "./text-fold";
import { parseCsvRows } from "./csv";
import { isSafePaymentLink } from "./payment-link";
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
  // Same link border as payment requests: https only, no embedded
  // credentials, no whitespace/control characters. The invoice and
  // amount ride as query parameters on the parsed URL, so an existing
  // query string or fragment cannot corrupt or swallow them, and a
  // non-positive amount or blank invoice never produces a pay link.
  const name = invoice.trim();
  const safe = name && amountMinor > 0n && isSafePaymentLink(link) ? link : "";
  let qrText = "";
  if (safe) {
    const url = new URL(safe);
    url.searchParams.set("invoice", name);
    url.searchParams.set("amount", amountMinor.toString());
    qrText = url.toString();
  }
  return { invoice: name, amountMinor: amountMinor.toString(), link: safe, qrText };
}
export function cashflowScenarios(openingMinor: bigint, weeklyNetMinor: bigint) {
  return (["base", "upside", "downside"] as const).map((name) => {
    // Upside improves the weekly net and downside worsens it, whichever
    // sign the net carries: a losing week loses less on the upside.
    // The cumulative total is exact rational arithmetic rounded half
    // away from zero, never a truncated weekly step repeated 13 times.
    const factor = name === "base" ? 100n
      : (name === "upside") === (weeklyNetMinor >= 0n) ? 120n : 70n;
    const weeks = Array.from({ length: 13 }, (_, i) => {
      const scaled = weeklyNetMinor * factor * BigInt(i + 1);
      const rounded = scaled >= 0n ? (scaled + 50n) / 100n : -((-scaled + 50n) / 100n);
      return openingMinor + rounded;
    });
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
