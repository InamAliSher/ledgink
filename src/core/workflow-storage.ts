// SPDX-License-Identifier: Apache-2.0
import type { ApprovalItem, InboxItem } from "./workflow";

export const workflowKeyFor = (active: string, name: string) =>
  active && active !== "default" ? `${name}.${active}` : name;

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v as Rec : null;
const records = (v: unknown): Rec[] =>
  Array.isArray(v) ? v.map(rec).filter((r): r is Rec => r !== null) : [];
const str = (v: unknown): string => typeof v === "string" ? v : "";
const big = (v: unknown): bigint | null => {
  if (typeof v === "bigint") return v;
  if (typeof v === "number" && Number.isSafeInteger(v)) return BigInt(v);
  return typeof v === "string" && /^-?\d+$/.test(v.trim()) ? BigInt(v.trim()) : null;
};

/** Parse stored approvals, dropping only the corrupt records.
 *  One bad amountMinor or a non-array payload must not wipe the
 *  whole list, matching the bundle restore sanitisation. */
export function parseApprovals(raw: string | null): ApprovalItem[] {
  let parsed: unknown;
  try { parsed = JSON.parse(raw ?? "[]"); } catch { return []; }
  return records(parsed).flatMap((a) => {
    const amountMinor = big(a.amountMinor);
    return amountMinor === null ? [] : [{
      id: str(a.id),
      kind: a.kind === "invoice" ? "invoice" as const : "bill" as const,
      label: str(a.label), amountMinor,
      state: (["pending", "approved", "rejected"].includes(str(a.state))
        ? str(a.state) : "pending") as ApprovalItem["state"],
      decidedBy: str(a.decidedBy), decidedAt: str(a.decidedAt),
    }];
  });
}

/** Parse the stored document inbox with the same per-record
 *  isolation: corrupt entries drop, valid ones survive. */
export function parseInbox(raw: string | null): InboxItem[] {
  let parsed: unknown;
  try { parsed = JSON.parse(raw ?? "[]"); } catch { return []; }
  return records(parsed).map((i) => ({
    id: str(i.id), name: str(i.name),
    kind: (["receipt", "invoice", "bill", "other"].includes(str(i.kind))
      ? str(i.kind) : "other") as InboxItem["kind"],
    receivedAt: str(i.receivedAt), done: i.done === true,
  }));
}

/** Approvals and inbox are read independently: corrupt JSON in
 *  one collection never empties the other. */
export function readWorkflow(active: string): { approvals: ApprovalItem[]; inbox: InboxItem[] } {
  const read = (name: string): string | null => {
    try { return localStorage.getItem(workflowKeyFor(active, name)); }
    catch { return null; }
  };
  return {
    approvals: parseApprovals(read("ledgink.approvals")),
    inbox: parseInbox(read("ledgink.inbox")),
  };
}
