import { useMemo, useState } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  Button, Calendar, CalendarCell, CalendarGrid, ComboBox, DateInput, DatePicker,
  DateSegment, Dialog, Heading, Input, Label, ListBox, ListBoxItem, Popover,
} from "react-aria-components";
import { formatMoney, parseMoney, proofTotals, type CurrencyCode } from "../../core/money";
import { spring } from "../../motion/tokens";

type Line = { id: string; account: string; description: string; amountMinor: bigint };
const ACCOUNTS = ["1000 Cash", "1010 Bank — Main", "2000 Accounts payable", "4000 Sales", "5000 Rent", "نقدی اکاؤنٹ"];
const seed: Line[] = [
  { id: "l1", account: "5000 Rent", description: "Office rent — December", amountMinor: 8500000n },
  { id: "l2", account: "1010 Bank — Main", description: "", amountMinor: -8500000n },
  { id: "l3", account: "4000 Sales", description: "Invoice INV-1042", amountMinor: 0n },
];

export function JournalScreen({ locale }: { locale: string }) {
  const [lines, setLines] = useState(seed);
  const [currency] = useState<CurrencyCode>("PKR");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const totals = useMemo(() => proofTotals(lines), [lines]);
  const valid = Object.keys(errors).length === 0 && lines.every((l) => l.amountMinor !== 0n || l.account === "4000 Sales");

  const commit = (id: string, text: string, side: "debit" | "credit") => {
    if (!text.trim()) {
      setLines((ls) => ls.map((l) => (l.id === id ? { ...l, amountMinor: 0n } : l)));
      setErrors((e) => { const n = { ...e }; delete n[id]; return n; });
      return;
    }
    const r = parseMoney(text, currency);
    if (!r.ok) { setErrors((e) => ({ ...e, [id]: r.error })); return; }
    setErrors((e) => { const n = { ...e }; delete n[id]; return n; });
    const signed = side === "debit" ? (r.amountMinor < 0n ? -r.amountMinor : r.amountMinor)
      : (r.amountMinor < 0n ? r.amountMinor : -r.amountMinor);
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, amountMinor: signed } : l)));
  };

  return (
    <section aria-label="Journal entry" className="mx-auto max-w-5xl p-6">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-xl font-semibold">Journal entry</h1>
          <p className="text-sm text-ink-muted">Draft · Local only · not server-confirmed</p>
        </div>
        <DatePicker aria-label="Journal date" className="ms-auto">
          <Label className="text-xs text-ink-muted">Date</Label>
          <div className="flex items-center gap-1 rounded-md border border-hairline bg-paper-raised px-2 py-1">
            <DateInput>{(s) => <DateSegment segment={s} className="px-0.5 tabular-nums outline-none focus:bg-accent-soft" />}</DateInput>
            <Button className="px-1 text-ink-muted" aria-label="Open calendar">▾</Button>
          </div>
          <Popover className="rounded-lg border border-hairline bg-paper-raised p-3 shadow-lg">
            <Dialog>
              <Calendar>
                <header className="flex items-center justify-between pb-2">
                  <Button slot="previous" aria-label="Previous month">‹</Button>
                  <Heading className="text-sm font-medium" />
                  <Button slot="next" aria-label="Next month">›</Button>
                </header>
                <CalendarGrid>{(d) => <CalendarCell date={d} className="size-8 rounded text-center text-sm leading-8 hover:bg-accent-soft data-[selected]:bg-accent data-[selected]:text-white" />}</CalendarGrid>
              </Calendar>
            </Dialog>
          </Popover>
        </DatePicker>
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs">Period: open</span>
        <span className="rounded-full border border-hairline px-2 py-0.5 text-xs">{currency}</span>
      </div>

      <div className="mt-5 overflow-hidden rounded-lg border border-hairline bg-paper-raised" role="grid" aria-label="Journal lines">
        <div className="grid grid-cols-[1.4fr_1.6fr_1fr_1fr] gap-px bg-paper-sunken px-3 text-xs font-medium text-ink-muted" style={{ height: "var(--row-height)", alignItems: "center" }}>
          <span>Account</span><span>Description</span><span className="text-end">Debit</span><span className="text-end">Credit</span>
        </div>
        {lines.map((line) => (
          <div key={line.id} role="row" className="grid grid-cols-[1.4fr_1.6fr_1fr_1fr] items-center gap-2 border-t border-hairline px-3" style={{ minHeight: "var(--row-height)" }}>
            <ComboBox aria-label="Account" defaultInputValue={line.account} allowsCustomValue>
              <div className="flex items-center">
                <Input className="w-full bg-transparent text-sm outline-none" />
                <Button aria-label="Show accounts" className="text-ink-muted">▾</Button>
              </div>
              <Popover className="rounded-lg border border-hairline bg-paper-raised p-1 shadow-lg">
                <ListBox className="outline-none">
                  {ACCOUNTS.map((a) => (
                    <ListBoxItem key={a} id={a} textValue={a} className="cursor-pointer rounded px-2 py-1 text-sm data-[focused]:bg-accent-soft">{a}</ListBoxItem>
                  ))}
                </ListBox>
              </Popover>
            </ComboBox>
            <input aria-label="Description" defaultValue={line.description} className="bg-transparent text-sm outline-none" />
            {(["debit", "credit"] as const).map((side) => {
              const show = side === "debit" ? line.amountMinor > 0n : line.amountMinor < 0n;
              const abs = line.amountMinor < 0n ? -line.amountMinor : line.amountMinor;
              return (
                <input
                  key={`${side}-${line.amountMinor.toString()}`}
                  aria-label={`${side} amount`}
                  className="money w-full bg-transparent text-sm outline-none"
                  placeholder="0.00"
                  defaultValue={show ? formatMoney(abs, currency, locale) : ""}
                  onBlur={(e) => commit(line.id, e.target.value, side)}
                  onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                />
              );
            })}
            {errors[line.id] && <p role="alert" className="col-span-4 pb-1 text-xs text-proof-bad">{errors[line.id]}</p>}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-muted">Try an expression like <code className="font-mono">120*1.1</code>, Urdu digits, or excess precision — it is flagged, never rounded.</p>

      <ProofBar totals={totals} currency={currency} locale={locale} valid={valid} />
    </section>
  );
}

export function ProofBar({ totals, currency, locale, valid }: {
  totals: ReturnType<typeof proofTotals>; currency: CurrencyCode; locale: string; valid: boolean;
}) {
  return (
    <div aria-live="polite" className="relative mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 overflow-hidden rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <AnimatePresence>
        {totals.balanced && (
          <m.span key="trace" aria-hidden className="absolute inset-x-0 top-0 h-0.5 origin-left bg-proof-ok rtl:origin-right"
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} exit={{ opacity: 0 }} transition={spring.settle} />
        )}
      </AnimatePresence>
      <span className="text-sm">Debit <strong className="money">{formatMoney(totals.debit, currency, locale)}</strong></span>
      <span className="text-sm">Credit <strong className="money">{formatMoney(totals.credit, currency, locale)}</strong></span>
      <span className="text-sm">Difference <strong className="money">{formatMoney(totals.difference, currency, locale)}</strong></span>
      <span className={`ms-auto inline-flex items-center gap-1.5 text-sm font-medium ${totals.balanced ? "text-proof-ok" : "text-proof-bad"}`}>
        {totals.balanced ? "✓ Balanced" : "✕ Unbalanced"}
      </span>
      <span className="text-xs text-ink-muted">{valid ? "Valid" : "Needs attention"} · Draft · Local</span>
    </div>
  );
}
