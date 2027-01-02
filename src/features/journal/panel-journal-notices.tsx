// SPDX-License-Identifier: Apache-2.0
import { useState, type Dispatch, type SetStateAction } from "react";
import { formatDate, formatUnit } from "../../core/dates";
import type { Attachment, EntryStatus, PostedEntry } from "../../core/ledger";
import type { JournalCommand, JournalLine } from "../../core/journal";
import { uuidv7 } from "../../core/id";
import { exportReminderState } from "../../core/storage";
import { blank, type Col } from "./fixtures";
import { fill, localiseMessage, makeL, matchesLocalisedText, type Locale } from "../../i18n/catalog";
import { capList, keyed, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { ListSearch } from "../../ui/ListSearch";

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
  const { locale, entries, lastExportAt, storageKb, templates, attachments, readOnly, status, journalDate, lockDate, issues, errors, dispatch, setAnnounce, setTemplates, setAttachments, focusCell, jumpToError } = props;
  const L = makeL(locale);
  const [templateSearch, setTemplateSearch] = useState("");
  const cappedTemplates = capList(templates.filter((t) => matchesLocalisedText(locale, templateSearch, [t.name])));
  const latestPosted = entries.reduce((max, e) => (e.date > max ? e.date : max), "");
  return (<>
{entries.length > 0 && exportReminderState(lastExportAt) !== "fresh" && (
  <p className="mt-3 rounded-md border border-warning px-3 py-1 text-sm text-warning">
    {exportReminderState(lastExportAt) === "stale" ? L("Last backup export was over a week ago.") : L("No backup exported yet.")}{" "}
    {fill(L("Books live only in this browser ({size}). Export a backup from More."), { size: formatUnit(storageKb, "kilobyte", locale) })}
  </p>
)}

{templates.length > 0 && (
  <div aria-label={L("Recurring templates")} className="mt-3 flex flex-wrap items-center gap-2 text-sm">
    <span className="text-xs text-ink-muted">{L("Templates")}</span>
    {templates.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={L("Search templates")} value={templateSearch} onChange={setTemplateSearch} />}
    {cappedTemplates.visible.map((t) => (
      <span key={t.id} className="flex items-center gap-1 rounded-md border border-hairline px-2 py-0.5">
        <button className="underline" disabled={readOnly} onClick={() => {
          dispatch({ type: "replaceAll", lines: [...t.lines.map((l) => ({ ...l, id: uuidv7() })), blank()] });
          setAnnounce(`Template loaded: ${t.name}`);
          focusCell(0, 0);
        }}>{t.name}</button>
        <button aria-label={fill(L("Delete template {name}"), { name: t.name })} className="text-ink-muted hover:text-proof-bad"
          onClick={() => setTemplates((prev) => prev.filter((x) => x.id !== t.id))}>{L("Remove")}</button>
      </span>
    ))}
    <ListCapNote capped={cappedTemplates} locale={locale} />
  </div>
)}

{attachments.length > 0 && (
  <ul aria-label={L("Attachments")} className="mt-3 flex flex-wrap gap-2 text-sm">
    {attachments.map((a) => (
      <li key={a.id} className="flex items-center gap-2 rounded-md border border-hairline px-2 py-1">
        <a href={a.dataUrl} download={a.name} className="underline">{a.name}</a>
        <span className="text-xs text-ink-muted">{formatUnit(Math.max(1, Math.round(a.size / 1024)), "kilobyte", locale)}</span>
        {!readOnly && (
          <button aria-label={fill(L("Remove {name}"), { name: a.name })} className="text-ink-muted hover:text-proof-bad"
            onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== a.id))}>{L("Remove")}</button>
        )}
      </li>
    ))}
  </ul>
)}

{status === "draft" && latestPosted && journalDate < latestPosted && (
  <p className="mt-3 rounded-md border border-warning px-3 py-1 text-sm text-warning">
    {fill(L("Backdated: latest posted entry is {latest}, this journal is {date}. Posting is allowed; the entry will sit before later journals."), { latest: formatDate(latestPosted, locale), date: formatDate(journalDate, locale) })}
  </p>
)}
{status === "draft" && lockDate && journalDate <= lockDate && (
  <p className="mt-3 rounded-md border border-proof-bad px-3 py-1 text-sm text-proof-bad">
    {fill(L("Period locked to {lockDate}. This journal cannot post on {journalDate}."), { lockDate: formatDate(lockDate, locale), journalDate: formatDate(journalDate, locale) })}
  </p>
)}

{(issues.length > 0 || Object.keys(errors).length > 0) && (
  <div role="alert" className="mt-3 rounded-lg border border-warning/50 bg-paper-raised px-4 py-2 text-sm">
    {keyed([...Object.values(errors), ...issues.map((i) => i.message)].slice(0, 4), (msg) => msg).map(({ item: msg, key }) => (
      <p key={key} className="text-proof-bad">{localiseMessage(locale, msg)}</p>
    ))}
    <button className="mt-1 text-xs underline" onClick={jumpToError}>{L("Jump to error (F8)")}</button>
  </div>
)}

  </>);
}
