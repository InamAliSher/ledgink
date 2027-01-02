// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL } from "../../i18n/catalog";

import { useState } from "react";
import { MAX_TIMESHEET_IMPORT_CHARS } from "../../core/timesheet";



export function TimesheetPanel({ onCreate, locale = "en-AU" }: {
  onCreate: (contact: string, text: string) => void; locale?: string;
}) {
  const L = makeL(locale);
  const [contact, setContact] = useState("");
  const [text, setText] = useState("");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label={L("Timesheet to invoice")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Timesheet to invoice")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("One row per task: description, hours, hourly rate.")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Contact")} <input maxLength={200} aria-label={L("Timesheet contact")} placeholder={L("Contact")} value={contact}
          onChange={(e) => setContact(e.target.value)} className={inputCls} /></label>
      </div>
      <label className="mt-2 block text-sm">{L("Rows")} <textarea maxLength={MAX_TIMESHEET_IMPORT_CHARS} aria-label={L("Timesheet rows")} value={text} onChange={(e) => setText(e.target.value)}
        rows={4} placeholder={L("Example only: Bookkeeping,7.5,2000")}
        className="w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      <button disabled={!contact.trim() || !text.trim()} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
        onClick={() => onCreate(contact, text)}>{L("Create invoice draft")}</button>
    </section>
  );
}

