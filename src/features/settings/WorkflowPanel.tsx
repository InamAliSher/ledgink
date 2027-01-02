// SPDX-License-Identifier: Apache-2.0
import { companyScopedKey } from "../../core/companies";
import { readStored } from "../../core/prefs";
import { uuidv7 } from "../../core/id";
import { capList } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { downloadBlob } from "../../ui/download";
import { fill, makeL } from "../../i18n/catalog";
import { useState } from "react";
import { type CurrencyCode } from "../../core/money";
import { formatDate, todayIso } from "../../core/dates";
const companyKey = (name: string) => companyScopedKey(name, readStored("ledgink.activeCompany"));
import {
  decideApproval, inboxQueue, localApiSchema, statementPortalHtml, webhookLogCsv,
  type ApprovalItem, type InboxItem,
} from "../../core/workflow";
import { MAX_WORKFLOW_ITEMS, MAX_WORKFLOW_LABEL_CHARS, parseApprovals, parseInbox } from "../../core/workflow-storage";

export function WorkflowPanel({ currency, locale = "en-AU" }: { currency: CurrencyCode; locale?: string }) {
  const L = makeL(locale);
  const stateLabel = (s: string) => ({ pending: L("pending"), approved: L("approved"), rejected: L("rejected") } as Record<string, string>)[s] ?? s;
  // Per-record isolation: one corrupt stored record drops alone
  // instead of emptying the list or crashing the queue render.
  const [approvals, setApprovals] = useState<ApprovalItem[]>(() => {
    try { return parseApprovals(localStorage.getItem(companyKey("ledgink.approvals"))); }
    catch { return []; }
  });
  const [inbox, setInbox] = useState<InboxItem[]>(() => {
    try { return parseInbox(localStorage.getItem(companyKey("ledgink.inbox"))); }
    catch { return []; }
  });
  const [label, setLabel] = useState("");
  const [docName, setDocName] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  // A storage failure (quota, private mode) must not escape the click
  // handler or leave the list looking saved: the change stays visible
  // for this session, the failure is announced, and callers keep the
  // typed label so the user can retry.
  const persist = (key: string, value: string): boolean => {
    try {
      localStorage.setItem(companyKey(key), value);
      setSaveStatus("");
      return true;
    } catch {
      setSaveStatus(L("Not saved on this device. Storage is full or unavailable; this change will be lost on reload."));
      return false;
    }
  };
  const save = (next: ApprovalItem[]): boolean => {
    next = next.slice(0, MAX_WORKFLOW_ITEMS);
    setApprovals(next);
    return persist("ledgink.approvals",
      JSON.stringify(next.map((a) => ({ ...a, amountMinor: a.amountMinor.toString() }))));
  };
  const saveInbox = (next: InboxItem[]): boolean => {
    next = next.slice(0, MAX_WORKFLOW_ITEMS);
    setInbox(next);
    return persist("ledgink.inbox", JSON.stringify(next));
  };
  const download = (name: string, text: string, type = "text/plain") => {
    downloadBlob(new Blob([text], { type }), name);
  };
  return (
    <section aria-label={L("Approvals and inbox")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{L("Approvals and document inbox")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Queue bills and invoices for approval, and documents waiting to be entered. Local only.")}
      </p>
      {saveStatus && <p role="status" className="mt-1 text-sm">{saveStatus}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Approval")} <input maxLength={MAX_WORKFLOW_LABEL_CHARS} aria-label={L("Approval label")} placeholder={L("Bill or invoice label")} value={label}
          onChange={(e) => setLabel(e.target.value)} className="rounded-md border border-hairline px-2 py-1 text-sm" /></label>
        <button disabled={!label.trim() || approvals.length >= MAX_WORKFLOW_ITEMS} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          onClick={() => {
            if (!label.trim()) return;
            if (save([...approvals, {
              id: uuidv7(), kind: "bill", label: label.trim(), amountMinor: 0n,
              state: "pending", decidedBy: "", decidedAt: "",
            }])) setLabel("");
          }}>{L("Queue for approval")}</button>
        <label className="text-sm">{L("Document")} <input maxLength={MAX_WORKFLOW_LABEL_CHARS} aria-label={L("Inbox document name")} placeholder={L("Document name")} value={docName}
          onChange={(e) => setDocName(e.target.value)} className="rounded-md border border-hairline px-2 py-1 text-sm" /></label>
        <button disabled={!docName.trim() || inbox.length >= MAX_WORKFLOW_ITEMS} className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => {
            if (!docName.trim()) return;
            if (saveInbox([...inbox, {
              id: uuidv7(), name: docName.trim(), kind: "other",
              receivedAt: todayIso(), done: false,
            }])) setDocName("");
          }}>{L("Add to inbox")}</button>
      </div>
      <ul className="mt-2 text-sm">
        {capList(approvals).visible.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 py-1">
            <span>{a.label} · {stateLabel(a.state)}{a.decidedBy ? fill(L(" by {name}"), { name: a.decidedBy }) : ""}</span>
            {a.state === "pending" && (<>
              <button aria-label={fill(L("Approve {label}"), { label: a.label })} className="underline" onClick={() =>
                save(decideApproval(approvals, a.id, "approved", "Owner", todayIso()))}>{L("Approve")}</button>
              <button aria-label={fill(L("Reject {label}"), { label: a.label })} className="underline" onClick={() =>
                save(decideApproval(approvals, a.id, "rejected", "Owner", todayIso()))}>{L("Reject")}</button>
            </>)}
          </li>
        ))}
        {capList(inboxQueue(inbox)).visible.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-2 py-1">
            <span>{L("Inbox:")} {i.name} · {formatDate(i.receivedAt, locale)}</span>
            <button aria-label={fill(L("Mark entered {name}"), { name: i.name })} className="underline" onClick={() =>
              saveInbox(inbox.map((x) => x.id === i.id ? { ...x, done: true } : x))}>{L("Mark entered")}</button>
          </li>
        ))}
      </ul>
      <ListCapNote capped={capList(approvals)} locale={locale} />
      <ListCapNote capped={capList(inboxQueue(inbox))} locale={locale} />
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download("ledgink-api-schema.json", JSON.stringify(localApiSchema, null, 2), "application/json")}>
          {L("Local API schema")}</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download("ledgink-webhook-log.csv", webhookLogCsv(approvals.map((a) => ({
            id: a.id, type: `approval.${a.state}`, at: a.decidedAt, payload: { label: a.label },
          })), locale), "text/csv")}>{L("Webhook event log")}</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download("statement.html", statementPortalHtml(L("Client"),
            approvals.map((a) => ({ date: a.decidedAt, label: a.label, amountMinor: a.amountMinor })), locale, currency),
            "text/html")}>{L("Client statement HTML")}</button>
      </div>
    </section>
  );
}
