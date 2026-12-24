// SPDX-License-Identifier: Apache-2.0
// Approval workflow, document inbox queue, webhook event log and
// local API export schema. All local, no network.
export type ApprovalState = "pending" | "approved" | "rejected";
export interface ApprovalItem {
  id: string;
  kind: "invoice" | "bill";
  label: string;
  amountMinor: bigint;
  state: ApprovalState;
  decidedBy: string;
  decidedAt: string;
}

export function decideApproval(
  items: ApprovalItem[], id: string, state: "approved" | "rejected",
  by: string, at: string,
): ApprovalItem[] {
  return items.map((item) =>
    item.id === id && item.state === "pending"
      ? { ...item, state, decidedBy: by, decidedAt: at }
      : item);
}

export interface InboxItem {
  id: string;
  name: string;
  kind: "receipt" | "invoice" | "bill" | "other";
  receivedAt: string;
  done: boolean;
}

export function inboxQueue(items: InboxItem[]): InboxItem[] {
  return items.filter((i) => !i.done)
    .sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));
}

export interface WebhookEvent {
  id: string;
  type: string;
  at: string;
  payload: Record<string, string>;
}

export function webhookLogCsv(events: WebhookEvent[]): string {
  const rows = ["id,type,at,payload"];
  for (const e of events) {
    rows.push([e.id, e.type, e.at, JSON.stringify(e.payload).replace(/"/g, '""')]
      .map((c) => `"${c}"`).join(","));
  }
  return rows.join("\n");
}

export const localApiSchema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Ledgink local export",
  type: "object",
  required: ["version", "entries", "documents"],
  properties: {
    version: { type: "integer", const: 1 },
    entries: {
      type: "array",
      items: {
        type: "object",
        required: ["seq", "date", "lines", "hash"],
        properties: {
          seq: { type: "integer" },
          date: { type: "string", format: "date" },
          hash: { type: "string" },
          lines: {
            type: "array",
            items: {
              type: "object",
              required: ["accountCode", "amountMinor"],
              properties: {
                accountCode: { type: "string" },
                amountMinor: { type: "string", pattern: "^-?\\d+$" },
              },
            },
          },
        },
      },
    },
    documents: { type: "array" },
  },
} as const;

export function statementPortalHtml(contact: string, rows: { date: string; label: string; amount: string }[]): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const body = rows.map((r) =>
    `<tr><td>${esc(r.date)}</td><td>${esc(r.label)}</td><td style="text-align:right">${esc(r.amount)}</td></tr>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Statement for ${esc(contact)}</title>
<style>body{font-family:system-ui;margin:2rem;color:#171512}table{border-collapse:collapse;width:100%}
td,th{border-bottom:1px solid #ddd;padding:.5rem;text-align:left}</style></head>
<body><h1>Statement for ${esc(contact)}</h1>
<p>Generated locally by Ledgink. This file is yours to share; Ledgink hosts nothing.</p>
<table><thead><tr><th>Date</th><th>Item</th><th style="text-align:right">Amount</th></tr></thead>
<tbody>${body}</tbody></table></body></html>`;
}
