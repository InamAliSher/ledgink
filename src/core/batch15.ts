// SPDX-License-Identifier: Apache-2.0
export function comparativeReport(current: Map<string, bigint>, prior: Map<string, bigint>) {
  const keys = new Set([...current.keys(), ...prior.keys()]);
  return [...keys].sort().map((account) => {
    const cur = current.get(account) ?? 0n;
    const prev = prior.get(account) ?? 0n;
    return { account, currentMinor: cur, priorMinor: prev, changeMinor: cur - prev };
  });
}
export function importerRoundtrip(csv: string) {
  const lines = csv.trim().split(/\r?\n/);
  const header = lines[0] ?? "";
  const rows = lines.slice(1).filter(Boolean);
  return { header, rowCount: rows.length, exported: [header, ...rows].join("\n") };
}
export function urduCompleteness(catalog: Record<string, string>, headings: Record<string, string>) {
  const missing = Object.keys(catalog).filter((key) => !catalog[key]);
  return { keys: Object.keys(catalog).length, headings: Object.keys(headings).length, missing };
}
export function serverApiPlan(baseUrl: string) {
  const url = new URL(baseUrl);
  if (url.protocol !== "https:" && url.hostname !== "localhost")
    throw new Error("Server API needs https or localhost");
  return { entries: `${url.origin}/api/entries`, sync: `${url.origin}/api/sync`,
    mode: "optional" as const, localFirst: true };
}
export function captureApprove(items: { id: string; status: string }[], id: string, approve: boolean) {
  return items.map((item) => item.id === id
    ? { ...item, status: approve ? "approved" : "rejected" } : item);
}
export function accountingCheck(lines: { amountMinor: bigint }[]) {
  const total = lines.reduce((sum, line) => sum + line.amountMinor, 0n);
  return { balanced: total === 0n, differenceMinor: total };
}
