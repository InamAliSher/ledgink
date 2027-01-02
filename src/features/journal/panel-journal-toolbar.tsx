// SPDX-License-Identifier: Apache-2.0
import { formatDate, formatNumber, formatTime } from "../../core/dates";
import { uuidv7 } from "../../core/id";
import { postEntry, type EntryStatus, type PostedEntry } from "../../core/ledger";
import { closingLines } from "../../core/reports";
import { canManage, type Role } from "../../core/roles";
import type { Account } from "../../core/accounts";
import type { JournalCommand, JournalLine } from "../../core/journal";
import type { CurrencyCode } from "../../core/money";
import type { ModuleLocks } from "../../core/module-locks";
import { ModuleLocksMenu } from "./module-locks-menu";
import { fill, joinMessages, makeL, errorAnnouncement } from "../../i18n/catalog";
import { blank, twentyLines } from "./fixtures";
import { MAX_TEMPLATE_LINES, MAX_TEMPLATE_NAME_CHARS } from "../../core/storage";
import { truncateText } from "../../core/share-feedback";

export interface JournalToolbarProps {
  readOnly: boolean; locale: string; status: EntryStatus;
  problems: string[]; currentEntry: PostedEntry | null; entries: PostedEntry[];
  accounts: Account[]; lines: JournalLine[]; focus: { r: number; c: number };
  journalDate: { toString(): string }; lockDate: string | null; currency: CurrencyCode;
  role: Role; moduleLocks: ModuleLocks; savedAt: string;
  idbStatus: "idle" | "saving" | "saved" | "fallback";
  dispatch: (action: JournalCommand) => void;
  focusCell: (r: number, c: 0, edit?: boolean) => void;
  addTaxLines: () => void; setHelp: (v: boolean) => void; post: () => void;
  newEntry: () => void; reverseEntry: (e: PostedEntry) => void;
  exportBackup: () => void; restoreSnapshot: () => Promise<void>;
  importBackup: (f: File) => void; setEntries: (fn: (p: PostedEntry[]) => PostedEntry[]) => void;
  setAnnounce: (m: string) => void; record: (m: string) => void;
  setTemplates: (fn: (p: { id: string; name: string; lines: JournalLine[] }[]) => { id: string; name: string; lines: JournalLine[] }[]) => void;
  attachFile: (f: File) => void; setLockDate: (v: string | null) => void;
  setModuleLocks: (v: ModuleLocks | ((p: ModuleLocks) => ModuleLocks)) => void;
  setErrors: (v: Record<string, string>) => void;
}
export function JournalToolbar(props: JournalToolbarProps) {
  const { readOnly, locale, status, problems, currentEntry, entries, accounts, lines, focus,
    journalDate, lockDate, currency, role, moduleLocks, savedAt, idbStatus, dispatch, focusCell,
    addTaxLines, setHelp, post, newEntry, reverseEntry, exportBackup, restoreSnapshot, importBackup,
    setEntries, setAnnounce, record, setTemplates, attachFile, setLockDate, setModuleLocks, setErrors } = props;
  const L = makeL(locale);
  return (
      <div className="mt-2 flex flex-wrap gap-2 text-sm sm:mt-4">
        <button disabled={readOnly} className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft"
          onClick={() => { dispatch({ type: "addLine", line: blank(), afterId: lines[focus.r]?.id }); focusCell(focus.r + 1, 0, true); }}>
          {L("Add line")} <kbd className="hidden text-xs text-ink-muted sm:inline">Alt+Enter</kbd>
        </button>
        <button disabled={readOnly} className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft"
          onClick={addTaxLines}>
          {L("Add tax lines")} <kbd className="hidden text-xs text-ink-muted sm:inline">Alt+T</kbd>
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={() => setHelp(true)}>
          {L("Shortcuts")} <kbd className="text-xs text-ink-muted">?</kbd>
        </button>
        <button disabled={readOnly} className="rounded-md bg-accent px-4 py-1 font-medium text-on-accent"
          onClick={post} title={problems.length ? joinMessages(locale, problems) : L("Post this journal")}>
          {status === "queued" ? (L("Queued…")) : L("Post entry")}
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={newEntry}>{L("New entry")}</button>
        {status === "posted" && currentEntry && (
          <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={() => reverseEntry(currentEntry)}>
            {L("Reverse")} #{currentEntry.seq}
          </button>
        )}
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft">{L("More")}</summary>
          <div className="absolute start-0 z-20 sm:end-0 sm:start-auto mt-1 flex w-52 flex-col gap-1 rounded-lg border border-hairline bg-paper-raised p-2 shadow-lg">
            <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">{L("Backup")}</p>
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft" onClick={exportBackup}>{L("Export backup")}</button>
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft" onClick={() => void restoreSnapshot()}>{L("Restore hourly snapshot")}</button>
            <label className="cursor-pointer rounded px-2 py-1 hover:bg-accent-soft">
              {L("Import backup")}
              <input type="file" accept="application/json" className="sr-only" aria-label={L("Import backup")}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) importBackup(f); e.target.value = ""; }} />
            </label>
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => {
                const closeLines = closingLines(entries, accounts, uuidv7);
                if (!closeLines.length) { setAnnounce("Nothing to close: no income or expense balances"); return; }
                void postEntry(entries, {
                  id: uuidv7(), idempotencyKey: `close-${Date.now()}`,
                  date: journalDate.toString(), lockDate, currency, lines: closeLines,
                }).then(({ entry }) => {
                  setEntries((prev) => [...prev, entry]);
                  setAnnounce(`Year-end close posted as entry #${entry.seq}. Lock the period to protect it.`); record(`Year-end close posted as entry #${entry.seq}`);
                }).catch((err: Error) => setAnnounce(errorAnnouncement(err)));
              }}>
              {L("Year-end close")}
            </button>
            <button disabled={readOnly} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => {
                const rawName = lines.find((l) => l.description.trim())?.description.trim() || "Recurring journal";
                const name = truncateText(rawName, MAX_TEMPLATE_NAME_CHARS);
                const kept = lines.filter((l) => l.account.trim() || l.amountMinor !== 0n);
                setTemplates((prev) => [...prev, {
                  id: uuidv7(), name,
                  lines: kept.slice(0, MAX_TEMPLATE_LINES).map((l) => ({ ...l, id: uuidv7() })),
                }]);
                setAnnounce(name !== rawName || kept.length > MAX_TEMPLATE_LINES
                  ? `Template saved with name or lines trimmed to the limit: ${name}`
                  : `Template saved: ${name}`);
              }}>
              {L("Save as recurring template")}
            </button>
            <label className="cursor-pointer rounded px-2 py-1 hover:bg-accent-soft">
              {L("Attach file")}
              <input type="file" className="sr-only" aria-label={L("Attach file")} disabled={readOnly}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) attachFile(f); e.target.value = ""; }} />
            </label>
            <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">{L("Period")}</p>
            <button disabled={!canManage(role)} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => { setLockDate(journalDate.toString()); setAnnounce(fill(L("Period locked to {date}"), { date: formatDate(journalDate.toString(), locale) })); }}>
              {L("Lock period to journal date")}
            </button>
            {lockDate && (
              <button disabled={!canManage(role)} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
                onClick={() => { setLockDate(null); setAnnounce("Period unlocked"); }}>
                {L("Unlock period")}
              </button>
            )}
            <ModuleLocksMenu canManageLocks={canManage(role)} locale={locale} journalDate={journalDate.toString()} moduleLocks={moduleLocks} setModuleLocks={setModuleLocks} setAnnounce={setAnnounce} />
            <button disabled={readOnly} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => { setErrors({}); dispatch({ type: "replaceAll", lines: twentyLines() }); focusCell(0, 0); }}>
              {fill(L("Load {count}-line example journal"), { count: formatNumber(20, locale) })}
            </button>
          </div>
        </details>
        <span className="self-center text-xs text-ink-muted" aria-live="polite">
          {savedAt ? fill(L("Saved locally {time}"), { time: formatTime(savedAt, locale) }) : L("Local autosave on")}
          {idbStatus === "saving" ? (L(" · database saving…")) : idbStatus === "saved" ? (L(" · database saved")) : idbStatus === "fallback" ? (L(" · database unavailable, browser copy stands")) : ""}
        </span>
        <span className="ms-auto hidden self-center text-xs text-ink-muted lg:block">{L("Arrows move · type to edit · Alt+B balance · Alt+D duplicate · Alt+C create account · Alt+T tax lines · paste rows · F8 next error")}</span>
      </div>
  );
}
