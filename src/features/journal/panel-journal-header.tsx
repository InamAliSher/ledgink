// SPDX-License-Identifier: Apache-2.0
import { Button, Calendar, CalendarCell, CalendarGrid, DateInput, DatePicker, DateSegment, Dialog, Heading, Label, Popover } from "react-aria-components";
import type { CalendarDate } from "@internationalized/date";
import { formatDate, formatNumber } from "../../core/dates";
import type { CurrencyCode } from "../../core/money";
import { countryMeta } from "../../core/company-profile";
import type { EntryStatus, PostedEntry } from "../../core/ledger";
import { fill, localiseCountryName, localiseTaxPackLabel, makeL, t, type Locale } from "../../i18n/catalog";
import { COLS } from "./fixtures";
import { sectionTitle } from "../../core/section-titles";

export interface JournalHeaderProps {
  section: string; locale: Locale; rtl: boolean; status: EntryStatus;
  currentEntry: PostedEntry | null; reversesSeq: number | null;
  mode: string; focus: { r: number; c: number };
  journalDate: CalendarDate; setJournalDate: (d: CalendarDate) => void;
  readOnly: boolean; lockDate: string | null; currency: CurrencyCode;
  entriesLength: number; country: string;
}
export function JournalHeader(props: JournalHeaderProps) {
  const { section, locale, status, currentEntry, reversesSeq, mode, focus, journalDate,
    setJournalDate, readOnly, lockDate, currency, country } = props;
  const L = makeL(locale);
  return (
      <div className="flex flex-wrap items-end gap-2 sm:gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">{section === "journal" ? t(locale, "journalEntry") : sectionTitle(section, locale)}</h1>
          <p className="hidden text-sm text-ink-muted sm:block">{section === "journal"
            ? `${status === "draft" ? L("Draft") : status === "queued" ? L("Queued in local outbox · not posted yet") : `${L("Posted")}${currentEntry ? ` #${currentEntry.seq}` : ""} · ${L("read-only")}`} · ${L("Local only · not server-confirmed")}${reversesSeq ? ` · ${fill(L("reverses #{seq}"), { seq: reversesSeq })}` : ""} · ${mode === "edit" ? L("Editing") : L("Navigating")} ${fill(L("row {row}"), { row: formatNumber(focus.r + 1, locale) })}, ${t(locale, (COLS[focus.c] ?? "account").toLowerCase() as "account")}`
            : L("Local only · your books stay in this browser")}</p>
        </div>
        {section === "journal" && (<>
        <DatePicker aria-label={L("Journal date")} className="ms-auto" value={journalDate} onChange={(d) => { if (d) setJournalDate(d); }} isReadOnly={readOnly}>
          <Label className="text-xs text-ink-muted">{L("Date")}</Label>
          <div className="flex items-center gap-1 rounded-md border border-hairline bg-paper-raised px-2 py-1">
            <DateInput>{(s) => <DateSegment segment={s} className="px-0.5 tabular-nums focus:bg-accent-soft" />}</DateInput>
            <Button className="px-1 text-ink-muted" aria-label={L("Open calendar")}>▾</Button>
          </div>
          <Popover className="rounded-lg border border-hairline bg-paper-raised p-3 shadow-lg">
            <Dialog>
              <Calendar>
                <header className="flex items-center justify-between pb-2">
                  <Button slot="previous" aria-label={L("Previous month")}>‹</Button>
                  <Heading className="text-sm font-medium" />
                  <Button slot="next" aria-label={L("Next month")}>›</Button>
                </header>
                <CalendarGrid>{(d) => <CalendarCell date={d} className="size-8 rounded text-center text-sm leading-8 hover:bg-accent-soft data-[selected]:bg-accent data-[selected]:text-on-accent" />}</CalendarGrid>
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs">{lockDate ? fill(L("Period locked to {date}"), { date: formatDate(lockDate, locale) }) : L("Period: open")}</span>
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs" title={L("Set in Company settings")}>
          {localiseCountryName(locale, country, countryMeta(country).name)} · {localiseTaxPackLabel(locale, countryMeta(country).taxPackLabel)} · {currency}
        </span>
        </>)}
      </div>
  );
}
