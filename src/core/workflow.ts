// SPDX-License-Identifier: Apache-2.0
// Approval workflow, document inbox queue, webhook event log and
// local API export schema. All local, no network.
import { serializeCsv, type CsvValue } from "./csv";
import { fill, makeL } from "../i18n/catalog";
import { localeMeta } from "../i18n/locales";
import { formatDate } from "./dates";
import { formatMoney, type CurrencyCode } from "./money";
import { truncateText } from "./share-feedback";

/** Export borders: a corrupt or restored list must not produce an
 *  unbounded download or HTML file. */
export const MAX_WORKFLOW_EXPORT_ROWS = 10_000;
type ApprovalState = "pending" | "approved" | "rejected";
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

/** Webhook log CSV: headers localise and the delimiter follows
 *  the locale; id, type, timestamp and the JSON payload are
 *  machine values and stay unchanged. */
export function webhookLogCsv(events: WebhookEvent[], locale = "en-AU"): string {
  const L = makeL(locale);
  const payload = (e: WebhookEvent) => JSON.stringify(Object.fromEntries(
    Object.entries(e.payload ?? {}).slice(0, 50)
      .map(([k, v]) => [truncateText(k, 200), truncateText(String(v), 1_000)])));
  const rows: CsvValue[][] = [[L("ID"), L("Type"), L("Time"), L("Payload")],
    ...events.slice(0, MAX_WORKFLOW_EXPORT_ROWS).map((e) =>
      [truncateText(e.id, 200), truncateText(e.type, 200), truncateText(e.at, 64), payload(e)] as CsvValue[])];
  return serializeCsv(rows, locale).trimEnd();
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

export function statementPortalHtml(
  contact: string,
  rows: { date: string; label: string; amountMinor: bigint }[],
  locale = "en-AU",
  currency: CurrencyCode = "PKR",
): string {
  const L = makeL(locale);
  const meta = localeMeta(locale);
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const title = fill(L("Statement for {contact}"), { contact: truncateText(contact, 500) });
  const body = rows.slice(0, MAX_WORKFLOW_EXPORT_ROWS).map((r) =>
    `<tr><td>${esc(r.date ? formatDate(r.date, locale) : "")}</td><td>${esc(truncateText(r.label, 500))}</td><td style="text-align:end"><bdi>${esc(formatMoney(r.amountMinor, currency, locale))} ${esc(currency)}</bdi></td></tr>`).join("");
  return `<!doctype html><html lang="${esc(meta.code)}" dir="${meta.dir}"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<style>body{font-family:system-ui;margin:2rem;color:#171512}table{border-collapse:collapse;width:100%}
td,th{border-bottom:1px solid #ddd;padding:.5rem;text-align:start}</style></head>
<body><h1>${esc(title)}</h1>
<p>${esc(L("Generated locally by Ledgink. This file is yours to share; Ledgink hosts nothing."))}</p>
<table><thead><tr><th>${esc(L("Date"))}</th><th>${esc(L("Item"))}</th><th style="text-align:end">${esc(L("Amount"))}</th></tr></thead>
<tbody>${body}</tbody></table></body></html>`;
}
