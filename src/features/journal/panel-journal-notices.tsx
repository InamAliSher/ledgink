// SPDX-License-Identifier: Apache-2.0
import type { Dispatch, SetStateAction } from "react";
import { formatDate } from "../../core/dates";
import { backdateWarning, type Attachment, type EntryStatus, type PostedEntry } from "../../core/ledger";
import type { JournalCommand, JournalLine } from "../../core/journal";
import { uuidv7 } from "../../core/id";
import { blank, type Col } from "./fixtures";
import type { Locale } from "../../i18n/catalog";

export interface JournalTemplate { id: string; name: string; lines: JournalLine[] }

export function JournalNotices(props: {
  rtl: boolean; locale: Locale; entries: PostedEntry[]; lastExportAt: string;
  storageKb: number; templates: JournalTemplate[]; attachments: Attachment[];
  readOnly: boolean; status: EntryStatus; journalDate: string; lockDate: string | null;
  issues: { message: string }[]; errors: Record<string, string>;
  dispatch: Dispatch<JournalCommand>;
  setAnnounce: (text: string) => void;
  setTemplates: Dispatch<SetStateAction<JournalTemplate[]>>;
  setAttachments: Dispatch<SetStateAction<Attachment[]>>;
  focusCell: (r: number, c: Col, allowNewRow?: boolean) => void;
  jumpToError: () => void;
}) {
  const { rtl, locale, entries, lastExportAt, storageKb, templates, attachments, readOnly, status, journalDate, lockDate, issues, errors, dispatch, setAnnounce, setTemplates, setAttachments, focusCell, jumpToError } = props;
  return (<>
{entries.length > 0 && (!lastExportAt || Date.now() - Date.parse(lastExportAt) > 7 * 86400000) && (
  <p className="mt-3 rounded-md border border-warning px-3 py-1 text-sm text-warning">
    {rtl ? (lastExportAt ? "آخری بیک اپ برآمد ایک ہفتے سے زیادہ پہلے تھی۔" : "ابھی کوئی بیک اپ برآمد نہیں ہوا۔") : lastExportAt ? "Last backup export was over a week ago." : "No backup exported yet."}{" "}
    {rtl ? `کھاتے صرف اس براؤزر میں ہیں (${storageKb} KB)۔ مزید سے بیک اپ برآمد کریں۔` : `Books live only in this browser (${storageKb} KB). Export a backup from More.`}
  </p>
)}

{templates.length > 0 && (
  <div aria-label={rtl ? "دہرائے جانے والے ٹیمپلیٹ" : "Recurring templates"} className="mt-3 flex flex-wrap items-center gap-2 text-sm">
    <span className="text-xs text-ink-muted">{rtl ? "ٹیمپلیٹ" : "Templates"}</span>
    {templates.map((t) => (
      <span key={t.id} className="flex items-center gap-1 rounded-md border border-hairline px-2 py-0.5">
        <button className="underline" disabled={readOnly} onClick={() => {
          dispatch({ type: "replaceAll", lines: [...t.lines.map((l) => ({ ...l, id: uuidv7() })), blank()] });
          setAnnounce(`Template loaded: ${t.name}`);
          focusCell(0, 0);
        }}>{t.name}</button>
        <button aria-label={`Delete template ${t.name}`} className="text-ink-muted hover:text-proof-bad"
          onClick={() => setTemplates((prev) => prev.filter((x) => x.id !== t.id))}>{rtl ? "ہٹائیں" : "Remove"}</button>
      </span>
    ))}
  </div>
)}

{attachments.length > 0 && (
  <ul aria-label={rtl ? "منسلکات" : "Attachments"} className="mt-3 flex flex-wrap gap-2 text-sm">
    {attachments.map((a) => (
      <li key={a.id} className="flex items-center gap-2 rounded-md border border-hairline px-2 py-1">
        <a href={a.dataUrl} download={a.name} className="underline">{a.name}</a>
        <span className="text-xs text-ink-muted">{Math.max(1, Math.round(a.size / 1024))} KB</span>
        {!readOnly && (
          <button aria-label={rtl ? `ہٹائیں ${a.name}` : `Remove ${a.name}`} className="text-ink-muted hover:text-proof-bad"
            onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== a.id))}>{rtl ? "ہٹائیں" : "Remove"}</button>
        )}
      </li>
    ))}
  </ul>
)}

{status === "draft" && backdateWarning(entries, journalDate) && (
  <p className="mt-3 rounded-md border border-warning px-3 py-1 text-sm text-warning">
    {backdateWarning(entries, journalDate)}. Posting is allowed; the entry will sit before later journals.
  </p>
)}
{status === "draft" && lockDate && journalDate <= lockDate && (
  <p className="mt-3 rounded-md border border-proof-bad px-3 py-1 text-sm text-proof-bad">
    {rtl ? `مدت ${formatDate(lockDate, locale)} تک بند ہے۔ یہ جرنل ${formatDate(journalDate, locale)} پر پوسٹ نہیں ہو سکتا۔` : `Period locked to ${formatDate(lockDate, locale)}. This journal cannot post on ${formatDate(journalDate, locale)}.`}
  </p>
)}

{(issues.length > 0 || Object.keys(errors).length > 0) && (
  <div role="alert" className="mt-3 rounded-lg border border-warning/50 bg-paper-raised px-4 py-2 text-sm">
    {[...Object.values(errors), ...issues.map((i) => i.message)].slice(0, 4).map((msg, i) => (
      <p key={i} className="text-proof-bad">{msg}</p>
    ))}
    <button className="mt-1 text-xs underline" onClick={jumpToError}>Jump to error (F8)</button>
  </div>
)}

  </>);
}
