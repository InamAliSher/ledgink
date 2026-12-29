// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";

import { useState } from "react";



export function TimesheetPanel({ onCreate }: {
  onCreate: (contact: string, text: string) => void;
}) {
  const [contact, setContact] = useState("");
  const [text, setText] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Timesheet to invoice" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Timesheet to invoice")}</h2>
      <p className="mt-1 text-sm text-ink-muted">One row per task: description, hours, hourly rate.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Contact <input aria-label="Timesheet contact" placeholder="Contact" value={contact}
          onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
      </div>
      <label className="mt-2 block text-sm">Rows <textarea aria-label="Timesheet rows" value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={"Example: Bookkeeping,7.5,2000"}
        className="w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      <button disabled={!contact.trim() || !text.trim()} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
        onClick={() => onCreate(contact, text)}>Create invoice draft</button>
    </section>
  );
}

