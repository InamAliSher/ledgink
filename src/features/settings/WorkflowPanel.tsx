// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatDate } from "../../core/dates";
const companyKey = (name: string) => {
  try {
    const active = localStorage.getItem("ledgink.activeCompany");
    return active && active !== "default" ? `${name}.${active}` : name;
  } catch { return name; }
};
import {
  decideApproval, inboxQueue, localApiSchema, statementPortalHtml, webhookLogCsv,
  type ApprovalItem, type InboxItem,
} from "../../core/workflow";

export function WorkflowPanel({ currency, locale = "en-AU" }: { currency: CurrencyCode; locale?: string }) {
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const stateLabel = (s: string) => !ur ? s : ({ pending: "منتظر", approved: "منظور", rejected: "مسترد" } as Record<string, string>)[s] ?? s;
  const [approvals, setApprovals] = useState<ApprovalItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(companyKey("ledgink.approvals")) ?? "[]")
      .map((a: ApprovalItem & { amountMinor: string }) => ({ ...a, amountMinor: BigInt(a.amountMinor) })); }
    catch { return []; }
  });
  const [inbox, setInbox] = useState<InboxItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(companyKey("ledgink.inbox")) ?? "[]"); }
    catch { return []; }
  });
  const [label, setLabel] = useState("");
  const [docName, setDocName] = useState("");
  const save = (next: ApprovalItem[]) => {
    setApprovals(next);
    localStorage.setItem(companyKey("ledgink.approvals"),
      JSON.stringify(next.map((a) => ({ ...a, amountMinor: a.amountMinor.toString() }))));
  };
  const saveInbox = (next: InboxItem[]) => {
    setInbox(next);
    localStorage.setItem(companyKey("ledgink.inbox"), JSON.stringify(next));
  };
  const download = (name: string, text: string, type = "text/plain") => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section aria-label={L("Approvals and inbox", "منظوریاں اور ان باکس")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{L("Approvals and document inbox", "منظوریاں اور دستاویز ان باکس")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Queue bills and invoices for approval, and documents waiting to be entered. Local only.", "بل اور انوائس منظوری کے لیے قطار میں لگائیں، اور درج ہونے کی منتظر دستاویزات۔ صرف مقامی۔")}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Approval", "منظوری")} <input aria-label={L("Approval label", "منظوری لیبل")} placeholder={L("Bill or invoice label", "بل یا انوائس لیبل")} value={label}
          onChange={(e) => setLabel(e.target.value)} className="rounded-md border border-hairline px-2 py-1 text-sm" /></label>
        <button disabled={!label.trim()} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => {
            if (!label.trim()) return;
            save([...approvals, {
              id: crypto.randomUUID(), kind: "bill", label: label.trim(), amountMinor: 0n,
              state: "pending", decidedBy: "", decidedAt: "",
            }]);
            setLabel("");
          }}>{L("Queue for approval", "منظوری کے لیے قطار")}</button>
        <label className="text-sm">{L("Document", "دستاویز")} <input aria-label={L("Inbox document name", "ان باکس دستاویز نام")} placeholder={L("Document name", "دستاویز نام")} value={docName}
          onChange={(e) => setDocName(e.target.value)} className="rounded-md border border-hairline px-2 py-1 text-sm" /></label>
        <button disabled={!docName.trim()} className="rounded-md border border-hairline px-3 py-1 text-sm disabled:opacity-50"
          onClick={() => {
            if (!docName.trim()) return;
            saveInbox([...inbox, {
              id: crypto.randomUUID(), name: docName.trim(), kind: "other",
              receivedAt: new Date().toISOString().slice(0, 10), done: false,
            }]);
            setDocName("");
          }}>{L("Add to inbox", "ان باکس میں شامل کریں")}</button>
      </div>
      <ul className="mt-2 text-sm">
        {approvals.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-2 py-1">
            <span>{a.label} · {stateLabel(a.state)}{a.decidedBy ? (ur ? ` از ${a.decidedBy}` : ` by ${a.decidedBy}`) : ""}</span>
            {a.state === "pending" && (<>
              <button aria-label={ur ? `منظور کریں ${a.label}` : `Approve ${a.label}`} className="underline" onClick={() =>
                save(decideApproval(approvals, a.id, "approved", "Owner", new Date().toISOString().slice(0, 10)))}>{L("Approve", "منظور کریں")}</button>
              <button aria-label={ur ? `مسترد کریں ${a.label}` : `Reject ${a.label}`} className="underline" onClick={() =>
                save(decideApproval(approvals, a.id, "rejected", "Owner", new Date().toISOString().slice(0, 10)))}>{L("Reject", "مسترد کریں")}</button>
            </>)}
          </li>
        ))}
        {inboxQueue(inbox).map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-2 py-1">
            <span>{L("Inbox:", "ان باکس:")} {i.name} · {formatDate(i.receivedAt, locale)}</span>
            <button aria-label={ur ? `درج شدہ نشان لگائیں ${i.name}` : `Mark entered ${i.name}`} className="underline" onClick={() =>
              saveInbox(inbox.map((x) => x.id === i.id ? { ...x, done: true } : x))}>{L("Mark entered", "درج شدہ نشان لگائیں")}</button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download("ledgink-api-schema.json", JSON.stringify(localApiSchema, null, 2), "application/json")}>
          {L("Local API schema", "مقامی API اسکیما")}</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download("ledgink-webhook-log.csv", webhookLogCsv(approvals.map((a) => ({
            id: a.id, type: `approval.${a.state}`, at: a.decidedAt, payload: { label: a.label },
          }))), "text/csv")}>{L("Webhook event log", "ویب ہک ایونٹ لاگ")}</button>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm"
          onClick={() => download("statement.html", statementPortalHtml("Client",
            approvals.map((a) => ({ date: a.decidedAt, label: a.label, amount: formatMoney(a.amountMinor, currency) }))),
            "text/html")}>{L("Client statement HTML", "کلائنٹ اسٹیٹمنٹ HTML")}</button>
      </div>
    </section>
  );
}
