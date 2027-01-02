// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL } from "../../i18n/catalog";

import { useState } from "react";
import { MAX_CHART_IMPORT_CHARS } from "../../core/chart-import";




export function ChartImportPanel({ onImport, locale = "en-AU" }: { onImport: (text: string) => void; locale?: string }) {
  const L = makeL(locale);
  const [text, setText] = useState("");
  return (
    <section aria-label={L("Chart import")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Import chart of accounts")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("CSV rows: code, name, optional role. Existing codes are skipped, never overwritten.")}</p>
      <label className="mt-2 block text-sm">{L("Chart CSV")} <textarea maxLength={MAX_CHART_IMPORT_CHARS} aria-label={L("Chart CSV")} value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={L("Example only: 6100,Marketing,expense (role token in English)")}
        className="w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      <button title={!text.trim() ? L("Enter text first") : undefined} disabled={!text.trim()} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
        onClick={() => onImport(text)}>{L("Import accounts")}</button>
    </section>
  );
}

