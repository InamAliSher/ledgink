// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { type PostedEntry } from "../../core/ledger";


import { activityCsv, auditCsv } from "../../core/audit-export";



export function AuditExportPanel({ entries, activity, locale = "en-AU" }: {
  entries: PostedEntry[]; activity: { at: string; text: string }[]; locale?: string;
}) {
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const download = (name: string, text: string) => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <section aria-label={L("Audit export", "آڈٹ برآمد")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Audit export")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Every posted line with its hash chain, plus the activity log. For your accountant or auditor.", "ہر پوسٹ شدہ لائن اس کی ہیش چین کے ساتھ، اور سرگرمی لاگ۔ آپ کے اکاؤنٹنٹ یا آڈیٹر کے لیے۔")}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button disabled={entries.length === 0} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => download(`ledgink-audit-${today}.csv`, auditCsv(entries))}>
          {ur ? `آڈٹ CSV ڈاؤن لوڈ کریں (${entries.length} اندراجات)` : `Download audit CSV (${entries.length} entries)`}
        </button>
        <button disabled={activity.length === 0} className="rounded-md border border-hairline px-3 py-1 text-sm disabled:opacity-50"
          onClick={() => download(`ledgink-activity-${today}.csv`, activityCsv(activity))}>
          {ur ? `سرگرمی CSV ڈاؤن لوڈ کریں (${activity.length} واقعات)` : `Download activity CSV (${activity.length} events)`}
        </button>
      </div>
      {entries.length === 0 && <p className="mt-1 text-sm text-ink-muted">{L("Post an entry before downloading the audit CSV.", "آڈٹ CSV ڈاؤن لوڈ کرنے سے پہلے اندراج پوسٹ کریں۔")}</p>}
      {activity.length === 0 && <p className="mt-1 text-sm text-ink-muted">{L("No activity yet to download.", "ڈاؤن لوڈ کے لیے ابھی کوئی سرگرمی نہیں۔")}</p>}
    </section>
  );
}

