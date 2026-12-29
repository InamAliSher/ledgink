// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";

import { useState } from "react";




export function ChartImportPanel({ onImport }: { onImport: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <section aria-label="Chart import" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Import chart of accounts")}</h2>
      <p className="mt-1 text-sm text-ink-muted">CSV rows: code, name, optional role. Existing codes are skipped, never overwritten.</p>
      <label className="mt-2 block text-sm">Chart CSV <textarea aria-label="Chart CSV" value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={"Example: 6100,Marketing,expense"}
        className="w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      <button title={!text.trim() ? "Enter text first" : undefined} disabled={!text.trim()} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => onImport(text)}>Import accounts</button>
    </section>
  );
}

