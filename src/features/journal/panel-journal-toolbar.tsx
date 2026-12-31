// SPDX-License-Identifier: Apache-2.0
import { formatDate } from "../../core/dates";
import { uuidv7 } from "../../core/id";
import { postEntry, type EntryStatus, type PostedEntry } from "../../core/ledger";
import { closingLines } from "../../core/reports";
import { canManage, type Role } from "../../core/roles";
import type { Account } from "../../core/accounts";
import type { JournalCommand, JournalLine } from "../../core/journal";
import type { CurrencyCode } from "../../core/money";
import type { ModuleLocks } from "../../core/module-locks";
import { ModuleLocksMenu } from "./module-locks-menu";
import { blank, twentyLines } from "./fixtures";

export interface JournalToolbarProps {
  rtl: boolean; readOnly: boolean; locale: string; status: EntryStatus;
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
  const { rtl, readOnly, locale, status, problems, currentEntry, entries, accounts, lines, focus,
    journalDate, lockDate, currency, role, moduleLocks, savedAt, idbStatus, dispatch, focusCell,
    addTaxLines, setHelp, post, newEntry, reverseEntry, exportBackup, restoreSnapshot, importBackup,
    setEntries, setAnnounce, record, setTemplates, attachFile, setLockDate, setModuleLocks, setErrors } = props;
  return (
      <div className="mt-2 flex flex-wrap gap-2 text-sm sm:mt-4">
        <button disabled={readOnly} className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft"
          onClick={() => { dispatch({ type: "addLine", line: blank(), afterId: lines[focus.r]?.id }); focusCell(focus.r + 1, 0, true); }}>
          {rtl ? "لائن شامل کریں" : "Add line"} <kbd className="hidden text-xs text-ink-muted sm:inline">Alt+Enter</kbd>
        </button>
        <button disabled={readOnly} className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft"
          onClick={addTaxLines}>
          {rtl ? "ٹیکس لائنیں شامل کریں" : "Add tax lines"} <kbd className="hidden text-xs text-ink-muted sm:inline">Alt+T</kbd>
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={() => setHelp(true)}>
          {rtl ? "شارٹ کٹ" : "Shortcuts"} <kbd className="text-xs text-ink-muted">?</kbd>
        </button>
        <button disabled={readOnly} className="rounded-md bg-accent px-4 py-1 font-medium text-on-accent"
          onClick={post} title={problems.length ? problems.join("; ") : rtl ? "یہ جرنل پوسٹ کریں" : "Post this journal"}>
          {status === "queued" ? (rtl ? "قطار میں…" : "Queued…") : rtl ? "اندراج پوسٹ کریں" : "Post entry"}
        </button>
        <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={newEntry}>{rtl ? "نیا اندراج" : "New entry"}</button>
        {status === "posted" && currentEntry && (
          <button className="rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft" onClick={() => reverseEntry(currentEntry)}>
            {rtl ? "الٹ" : "Reverse"} #{currentEntry.seq}
          </button>
        )}
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-md border border-hairline px-3 py-1 hover:bg-accent-soft">{rtl ? "مزید" : "More"}</summary>
          <div className="absolute start-0 z-20 sm:end-0 sm:start-auto mt-1 flex w-52 flex-col gap-1 rounded-lg border border-hairline bg-paper-raised p-2 shadow-lg">
            <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">{rtl ? "بیک اپ" : "Backup"}</p>
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft" onClick={exportBackup}>{rtl ? "بیک اپ برآمد کریں" : "Export backup"}</button>
            <button className="rounded px-2 py-1 text-start hover:bg-accent-soft" onClick={() => void restoreSnapshot()}>{rtl ? "فی گھنٹہ اسنیپ شاٹ بحال کریں" : "Restore hourly snapshot"}</button>
            <label className="cursor-pointer rounded px-2 py-1 hover:bg-accent-soft">
              {rtl ? "بیک اپ درآمد کریں" : "Import backup"}
              <input type="file" accept="application/json" className="sr-only" aria-label={rtl ? "بیک اپ درآمد کریں" : "Import backup"}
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
                }).catch((err: Error) => setAnnounce(err.message));
              }}>
              {rtl ? "سالانہ بندش" : "Year-end close"}
            </button>
            <button disabled={readOnly} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => {
                const name = lines.find((l) => l.description.trim())?.description.trim() || "Recurring journal";
                setTemplates((prev) => [...prev, {
                  id: uuidv7(), name,
                  lines: lines.filter((l) => l.account.trim() || l.amountMinor !== 0n)
                    .map((l) => ({ ...l, id: uuidv7() })),
                }]);
                setAnnounce(`Template saved: ${name}`);
              }}>
              {rtl ? "دہرایا جانے والا ٹیمپلیٹ محفوظ کریں" : "Save as recurring template"}
            </button>
            <label className="cursor-pointer rounded px-2 py-1 hover:bg-accent-soft">
              {rtl ? "فائل منسلک کریں" : "Attach file"}
              <input type="file" className="sr-only" aria-label={rtl ? "فائل منسلک کریں" : "Attach file"} disabled={readOnly}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) attachFile(f); e.target.value = ""; }} />
            </label>
            <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">{rtl ? "مدت" : "Period"}</p>
            <button disabled={!canManage(role)} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => { setLockDate(journalDate.toString()); setAnnounce(rtl ? `مدت ${formatDate(journalDate.toString(), locale)} تک بند` : `Period locked to ${formatDate(journalDate.toString(), locale)}`); }}>
              {rtl ? "مدت جرنل تاریخ تک بند کریں" : "Lock period to journal date"}
            </button>
            {lockDate && (
              <button disabled={!canManage(role)} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
                onClick={() => { setLockDate(null); setAnnounce("Period unlocked"); }}>
                {rtl ? "مدت کھولیں" : "Unlock period"}
              </button>
            )}
            <ModuleLocksMenu canManageLocks={canManage(role)} rtl={rtl} locale={locale} journalDate={journalDate.toString()} moduleLocks={moduleLocks} setModuleLocks={setModuleLocks} setAnnounce={setAnnounce} />
            <button disabled={readOnly} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
              onClick={() => { setErrors({}); dispatch({ type: "replaceAll", lines: twentyLines() }); focusCell(0, 0); }}>
              {rtl ? "20 لائن مثال جرنل لوڈ کریں" : "Load 20-line example journal"}
            </button>
          </div>
        </details>
        <span className="self-center text-xs text-ink-muted" aria-live="polite">
          {savedAt ? (rtl ? `مقامی محفوظ ${new Date(savedAt).toLocaleTimeString(locale)}` : `Saved locally ${new Date(savedAt).toLocaleTimeString(locale)}`) : rtl ? "مقامی خودکار محفوظ آن" : "Local autosave on"}
          {idbStatus === "saving" ? (rtl ? " · ڈیٹا بیس محفوظ ہو رہا ہے…" : " · database saving…") : idbStatus === "saved" ? (rtl ? " · ڈیٹا بیس محفوظ" : " · database saved") : idbStatus === "fallback" ? (rtl ? " · ڈیٹا بیس دستیاب نہیں، براؤزر نقل موجود" : " · database unavailable, browser copy stands") : ""}
        </span>
        <span className="ms-auto hidden self-center text-xs text-ink-muted lg:block">{rtl ? "تیر حرکت · لکھ کر ترمیم · Alt+B توازن · Alt+D نقل · Alt+C کھاتہ بنائیں · Alt+T ٹیکس لائنیں · قطاریں چسپاں کریں · F8 اگلی غلطی" : "Arrows move · type to edit · Alt+B balance · Alt+D duplicate · Alt+C create account · Alt+T tax lines · paste rows · F8 next error"}</span>
      </div>
  );
}
