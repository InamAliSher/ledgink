// SPDX-License-Identifier: Apache-2.0
import { Button, Calendar, CalendarCell, CalendarGrid, DateInput, DatePicker, DateSegment, Dialog, Heading, Label, Popover } from "react-aria-components";
import type { CalendarDate } from "@internationalized/date";
import { AriaSelect } from "../../ui/AriaSelect";
import { formatDate } from "../../core/dates";
import type { CurrencyCode } from "../../core/money";
import { COUNTRY_PACKS } from "../../core/tax";
import type { EntryStatus, PostedEntry } from "../../core/ledger";
import { t, type Locale } from "../../i18n/catalog";
import { COLS } from "./fixtures";

export interface JournalHeaderProps {
  section: string; locale: Locale; rtl: boolean; status: EntryStatus;
  currentEntry: PostedEntry | null; reversesSeq: number | null;
  mode: string; focus: { r: number; c: number };
  journalDate: CalendarDate; setJournalDate: (d: CalendarDate) => void;
  readOnly: boolean; lockDate: string | null; currency: CurrencyCode;
  entriesLength: number; setAnnounce: (m: string) => void;
  setCurrency: (c: CurrencyCode) => void; country: string; setCountry: (c: string) => void;
}
export function JournalHeader(props: JournalHeaderProps) {
  const { section, locale, rtl, status, currentEntry, reversesSeq, mode, focus, journalDate,
    setJournalDate, readOnly, lockDate, currency, entriesLength, setAnnounce, setCurrency,
    country, setCountry } = props;
  const entries = { length: entriesLength };
  return (
      <div className="flex flex-wrap items-end gap-2 sm:gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">{section === "journal" ? t(locale, "journalEntry") : ({ orders: "Quotes & orders", assets: "Assets & loans", tax: "Tax & e-invoice", settings: "Settings & tools" } as Record<string, string>)[section] ?? section.charAt(0).toUpperCase() + section.slice(1)}</h1>
          <p className="hidden text-sm text-ink-muted sm:block">{section === "journal"
            ? rtl
              ? `${status === "draft" ? "مسودہ" : status === "queued" ? "مقامی قطار میں · ابھی پوسٹ نہیں" : `پوسٹ شدہ${currentEntry ? ` #${currentEntry.seq}` : ""} · صرف پڑھنے کے لیے`} · صرف مقامی · سرور سے تصدیق نہیں${reversesSeq ? ` · الٹ #${reversesSeq}` : ""} · ${mode === "edit" ? "ترمیم" : "نیویگیشن"} قطار ${focus.r + 1}`
              : `${status === "draft" ? "Draft" : status === "queued" ? "Queued in local outbox · not posted yet" : `Posted${currentEntry ? ` #${currentEntry.seq}` : ""} · read-only`} · Local only · not server-confirmed${reversesSeq ? ` · reverses #${reversesSeq}` : ""} · ${mode === "edit" ? "Editing" : "Navigating"} row ${focus.r + 1}, ${COLS[focus.c]}`
            : rtl ? "صرف مقامی · آپ کے کھاتے اسی براؤزر میں رہتے ہیں" : "Local only · your books stay in this browser"}</p>
        </div>
        {section === "journal" && (<>
        <DatePicker aria-label={rtl ? "جرنل تاریخ" : "Journal date"} className="ms-auto" value={journalDate} onChange={(d) => { if (d) setJournalDate(d); }} isReadOnly={readOnly}>
          <Label className="text-xs text-ink-muted">{rtl ? "تاریخ" : "Date"}</Label>
          <div className="flex items-center gap-1 rounded-md border border-hairline bg-paper-raised px-2 py-1">
            <DateInput>{(s) => <DateSegment segment={s} className="px-0.5 tabular-nums focus:bg-accent-soft" />}</DateInput>
            <Button className="px-1 text-ink-muted" aria-label={rtl ? "کیلنڈر کھولیں" : "Open calendar"}>▾</Button>
          </div>
          <Popover className="rounded-lg border border-hairline bg-paper-raised p-3 shadow-lg">
            <Dialog>
              <Calendar>
                <header className="flex items-center justify-between pb-2">
                  <Button slot="previous" aria-label={rtl ? "پچھلا مہینہ" : "Previous month"}>‹</Button>
                  <Heading className="text-sm font-medium" />
                  <Button slot="next" aria-label={rtl ? "اگلا مہینہ" : "Next month"}>›</Button>
                </header>
                <CalendarGrid>{(d) => <CalendarCell date={d} className="size-8 rounded text-center text-sm leading-8 hover:bg-accent-soft data-[selected]:bg-accent data-[selected]:text-on-accent" />}</CalendarGrid>
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs">{lockDate ? (rtl ? `مدت ${formatDate(lockDate, locale)} تک بند` : `Period locked to ${formatDate(lockDate, locale)}`) : rtl ? "مدت: کھلی" : "Period: open"}</span>
        <label className="text-xs text-ink-muted">
          <AriaSelect hideLabelMobile label={rtl ? "کرنسی" : "Currency"} value={currency} onChange={(value) => { if (entries.length > 0 && value !== currency) { setAnnounce(rtl ? "پہلے اندراج کے بعد بنیادی کرنسی تبدیل نہیں ہو سکتی، ورنہ سارے کھاتے دوبارہ لیبل ہو جائیں گے۔" : "Base currency is locked after the first posting, otherwise every balance would be relabelled and rescaled."); return; } setCurrency(value as CurrencyCode); }} options={(["PKR", "AUD", "USD", "EUR", "GBP", "INR", "JPY", "KWD"] as CurrencyCode[]).map((c) => ({ value: c, label: c }))} />
        </label>
        <label className="text-xs text-ink-muted">
          <AriaSelect hideLabelMobile label={rtl ? "ٹیکس پیک" : "Tax pack"} value={country} onChange={setCountry} options={COUNTRY_PACKS.map((p) => ({ value: p.country, label: `${p.country} ${p.version}` }))} />
        </label>
        </>)}
      </div>
  );
}
