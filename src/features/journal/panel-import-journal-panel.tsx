// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL } from "../../i18n/catalog";

import { useState } from "react";
import { csvDelimiterForLocale } from "../../core/csv";
import { MAX_JOURNAL_IMPORT_CHARS } from "../../core/import-journal";






export function ImportJournalPanel({ onImport, locale = "en-AU" }: {
  onImport: (text: string) => void; locale?: string;
}) {
  const L = makeL(locale);
  const [text, setText] = useState("");
  return (
    <section aria-label={L("Import journal")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Import from Xero or QuickBooks")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("Paste a journal CSV export. It loads as a draft for review; nothing posts silently.")}
      </p>
      <label className="mt-2 block text-sm">{L("Journal CSV")} <textarea maxLength={MAX_JOURNAL_IMPORT_CHARS} aria-label={L("Journal CSV")} value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={[L("Date"), L("Account"), L("Description"), L("Debit"), L("Credit")].join(csvDelimiterForLocale(locale))}
        className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      <button title={!text.trim() ? L("Enter text first") : undefined} disabled={!text.trim()} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
        onClick={() => onImport(text)}>{L("Load as draft")}</button>
      {!text.trim() && <span className="ms-2 text-xs text-ink-muted">{L("Paste a journal CSV first.")}</span>}
    </section>
  );
}

