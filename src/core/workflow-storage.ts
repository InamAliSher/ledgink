// SPDX-License-Identifier: Apache-2.0
import type { ApprovalItem, InboxItem } from "./workflow";
import { truncateText } from "./share-feedback";

/** Workflow lists live in localStorage and render whole, so count,
 *  field length and the stored payload itself are capped. Past a cap
 *  the earliest records survive; nothing renders unbounded. */
export const MAX_WORKFLOW_ITEMS = 1_000;
export const MAX_WORKFLOW_RAW_CHARS = 2_000_000;
export const MAX_WORKFLOW_LABEL_CHARS = 500;

export const workflowKeyFor = (active: string, name: string) =>
  active && active !== "default" ? `${name}.${active}` : name;

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v as Rec : null;
const records = (v: unknown): Rec[] =>
  Array.isArray(v) ? v.map(rec).filter((r): r is Rec => r !== null) : [];
const str = (v: unknown, limit = 200): string =>
  typeof v === "string" ? truncateText(v, limit) : "";
const big = (v: unknown): bigint | null => {
  if (typeof v === "bigint") return v;
  if (typeof v === "number" && Number.isSafeInteger(v)) return BigInt(v);
  return typeof v === "string" && /^-?\d{1,50}$/.test(v.trim()) ? BigInt(v.trim()) : null;
};

/** Parse stored approvals, dropping only the corrupt records.
 *  One bad amountMinor or a non-array payload must not wipe the
 *  whole list, matching the bundle restore sanitisation. */
function parseList(raw: string | null): Rec[] {
  if (raw !== null && raw.length > MAX_WORKFLOW_RAW_CHARS) return [];
  let parsed: unknown;
  try { parsed = JSON.parse(raw ?? "[]"); } catch { return []; }
  const seen = new Set<string>();
  return records(parsed).filter((r) => {
    const id = str(r.id);
    if (!id) return true;
    if (seen.has(id)) return false;
    seen.add(id); return true;
  }).slice(0, MAX_WORKFLOW_ITEMS);
}

export function parseApprovals(raw: string | null): ApprovalItem[] {
  return parseList(raw).flatMap((a) => {
    const amountMinor = big(a.amountMinor);
    return amountMinor === null ? [] : [{
      id: str(a.id),
      kind: a.kind === "invoice" ? "invoice" as const : "bill" as const,
      label: str(a.label, MAX_WORKFLOW_LABEL_CHARS), amountMinor,
      state: (["pending", "approved", "rejected"].includes(str(a.state))
        ? str(a.state) : "pending") as ApprovalItem["state"],
      decidedBy: str(a.decidedBy), decidedAt: str(a.decidedAt, 64),
    }];
  });
}

/** Parse the stored document inbox with the same per-record
 *  isolation: corrupt entries drop, valid ones survive. */
export function parseInbox(raw: string | null): InboxItem[] {
  return parseList(raw).map((i) => ({
    id: str(i.id), name: str(i.name, MAX_WORKFLOW_LABEL_CHARS),
    kind: (["receipt", "invoice", "bill", "other"].includes(str(i.kind))
      ? str(i.kind) : "other") as InboxItem["kind"],
    receivedAt: str(i.receivedAt, 64), done: i.done === true,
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
