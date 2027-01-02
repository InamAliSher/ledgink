// SPDX-License-Identifier: Apache-2.0
import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { ListSearch } from "../../ui/ListSearch";
import { TrapDialog } from "../../ui/TrapDialog";
import { Bidi } from "../../ui/Bidi";
import { compareDisplayNames, fill, panelTitle, makeL, localiseMessage, localiseAccountLabel, matchesLocalisedText } from "../../i18n/catalog";
import { exponentFor, formatMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";
import { useState } from "react";

import { accountLedger, agedPayables, agedReceivables, balanceSheet, profitLoss, reportCsv, taxSummary, type ReportLine } from "../../core/reports";
import { closeChecklist, closeReady } from "../../core/close-checklist";
import type { BankLine } from "../../core/bank";
import type { Account } from "../../core/accounts";
import { type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";
import type { InventoryItem } from "../../core/inventory";

import { accountBalances as balancesOf } from "../../core/ledger";
import { formatDate, formatNumber, formatRange, MIN_INPUT_DATE, MAX_INPUT_DATE } from "../../core/dates";
import { pluralText, type PluralId } from "../../i18n/plurals";


function ReportRows({ lines, currency, locale }: {
  lines: ReportLine[]; currency: CurrencyCode; locale: string;
}) {
  const L = makeL(locale);
  const [search, setSearch] = useState("");
  const capped = capList(lines.filter((l) => matchesLocalisedText(locale, search, [l.account, localiseAccountLabel(locale, l.account)])));
  return (<>
    {lines.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={`${L("Search")} — ${L("Account")}`} value={search} onChange={setSearch} />}
    <ul className="mt-1 space-y-1 text-sm">
      {capped.visible.map((l) => (
        <li key={l.account} className="flex items-center gap-3">
          <span>{localiseAccountLabel(locale, l.account)}</span>
          <span className="money ms-auto">{formatMoney(l.amount, currency, locale)}</span>
        </li>
      ))}
      {lines.length === 0 && <li className="text-ink-muted">{L("None")}</li>}
    </ul>
    <ListCapNote capped={capped} locale={locale} />
  </>);
}

export function Reports({ entries, chart, currency, locale, documents, bankLines, pack, today, lockDate, onLockPeriod, items = [] }: {
  entries: PostedEntry[]; chart: Account[]; currency: CurrencyCode; locale: string;
  documents: Document[]; bankLines: BankLine[]; pack: CountryPack; today: string;
  lockDate: string | null; onLockPeriod: () => void; items?: InventoryItem[];
}) {
  const [ledgerAccount, setLedgerAccount] = useState<string | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  if (!entries.length) return null;
  const invalidRange = Boolean(from && to && from > to);
  const inPeriod = entries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const pl = profitLoss(entries, chart, from, to, locale);
  const bs = balanceSheet(entries, chart, to, locale);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const L = makeL(locale);
  const [taxSearch, setTaxSearch] = useState("");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const taxRows = taxSummary(inPeriod, locale);
  const cappedTax = capList(taxRows.filter((row) => matchesLocalisedText(locale, taxSearch, [row.code])));
  const ledgerAccounts = [...accountBalances(entries.filter((e) => !to || e.date <= to)).keys()]
    .sort((a, b) => compareDisplayNames(locale)(localiseAccountLabel(locale, a), localiseAccountLabel(locale, b)));
  const cappedLedgerAccounts = capList(ledgerAccounts.filter((account) =>
    account === ledgerAccount || matchesLocalisedText(locale, ledgerSearch, [account, localiseAccountLabel(locale, account)])));
  const checkLabel = (label: string) => ({
    "Trial balance ties out": L("Trial balance ties out"),
    "Draft documents reviewed": L("Draft documents reviewed"),
    "Bank lines matched": L("Bank lines matched"),
    "Overdue documents followed up": L("Overdue documents followed up"),
    "Tax payable reviewed": L("Tax payable reviewed"),
    "Control accounts tie to subledgers": L("Control accounts tie to subledgers"),
  } as Record<string, string>)[label] ?? label;
  const checkDetail = (detail: string) => {
    const counted: [RegExp, PluralId][] = [
      [/^(\d+) drafts remain$/, "draftsRemain"],
      [/^(\d+) unmatched$/, "unmatched"],
      [/^(\d+) overdue$/, "overdue"],
    ];
    const differences = detail.match(/^Differences AR (-?\d+) AP (-?\d+) inventory (-?\d+) minor units$/);
    if (differences) return fill(L("Differences AR {ar} AP {ap} inventory {inventory} minor units"),
      { ar: differences[1]!, ap: differences[2]!, inventory: differences[3]! });
    for (const [pattern, template] of counted) {
      const match = detail.match(pattern);
      if (match) return pluralText(locale, Number(match[1]), template);
    }
    return ({
      "Debits equal credits": L("Debits equal credits"),
      "Out of balance": L("Out of balance"),
      "No drafts": L("No drafts"),
      "All matched or none imported": L("All matched or none imported"),
      "None overdue": L("None overdue"),
      "Tax payable balance remains": L("Tax payable balance remains"),
      "No tax payable balance": L("No tax payable balance"),
      "Receivables, payables and inventory agree": L("Receivables, payables and inventory agree"),
    } as Record<string, string>)[detail] ?? detail;
  };
  const agedLabel = (label: string) => ({
    "Current": L("Current"),
    "1-30 days overdue": fill(L("{range} days overdue"), { range: formatRange(1, 30, locale) }),
    "31-60 days overdue": fill(L("{range} days overdue"), { range: formatRange(31, 60, locale) }),
    "Over 60 days": fill(L("Over {threshold} days"), { threshold: formatNumber(60, locale) }),
  } as Record<string, string>)[label] ?? label;
  return (
    <section aria-label={L("Reports")} className="mt-4">
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <label>{L("From")} <input type="date" min={MIN_INPUT_DATE} max={MAX_INPUT_DATE} lang={locale} aria-label={L("Reports from date")} value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        <label>{L("To / as at")} <input type="date" min={MIN_INPUT_DATE} max={MAX_INPUT_DATE} lang={locale} aria-label={L("Reports to date")} value={to} onChange={(e) => setTo(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        {(from || to) && <button className="underline" onClick={() => { setFrom(""); setTo(""); }}>{L("All dates")}</button>}
        <span className="text-ink-muted">{fill(L("Profit and loss uses the period. Balance sheet is as at the end date. {entries}"), { entries: pluralText(locale, inPeriod.length, "postedEntriesInPeriod") })}</span>
      </div>
      {invalidRange && <p className="mb-4 text-sm text-warning">{L("From date is after To date, so profit and loss matches no entries.")}</p>}
      <div className="mb-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{L("Period close checklist")}</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {closeChecklist(entries, documents, bankLines, pack, today, items, chart).map((check) => (
            <li key={check.label} className="flex gap-2">
              <span aria-hidden>{check.ok ? "✓" : "○"}</span>
              <span>{checkLabel(check.label)}</span>
              <span className="ms-auto text-ink-muted">{checkDetail(check.detail)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-ink-muted">
          {lockDate ? fill(L("Period locked to {date}."), { date: formatDate(lockDate, locale) })
            : closeReady(closeChecklist(entries, documents, bankLines, pack, today, items, chart))
              ? L("Ready to lock the period.")
              : L("Clear the open items, then lock the period.")}
          {" "}{L("Lock covers journal postings; module locks cover documents, bank, payroll and inventory.")}
        </p>
        {!lockDate && (
          <button disabled={!closeReady(closeChecklist(entries, documents, bankLines, pack, today, items, chart))}
            className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed"
            onClick={() => { if (window.confirm(fill(L("Lock period to {date}? Postings on or before that date will be refused."), { date: formatDate(today, locale) }))) onLockPeriod(); }}>
            {fill(L("Lock period to {date}"), { date: formatDate(today, locale) })}
          </button>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Profit and loss")}</h2>
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Income")}</h3>
        <ReportRows lines={pl.income} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Expenses")}</h3>
        <ReportRows lines={pl.expenses} currency={currency} locale={locale} />
        <p className="mt-2 flex border-t border-hairline pt-2 text-sm font-semibold">
          {L("Net profit")} <span className="money ms-auto">{money(pl.netProfit)}</span>
        </p>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Balance sheet")}</h2>
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Assets")}</h3>
        <ReportRows lines={bs.assets} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Liabilities")}</h3>
        <ReportRows lines={bs.liabilities} currency={currency} locale={locale} />
        <h3 className="mt-2 text-xs font-medium text-ink-muted">{L("Equity")}</h3>
        <ReportRows lines={bs.equity} currency={currency} locale={locale} />
        <p className="mt-2 flex text-sm">
          {L("Retained earnings (net profit)")} <span className="money ms-auto">{money(bs.retainedEarnings)}</span>
        </p>
        <p className="mt-2 border-t border-hairline pt-2 text-xs text-ink-muted">
          {bs.balances ? L("Balance sheet balances.") : L("Balance sheet does not balance. Investigate.")}
        </p>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3">
        <h2 className="text-sm font-semibold">{panelTitle("Aged receivables")}</h2>
        <p className="mt-1 text-sm text-ink-muted">{fill(L("Posted documents only, aged as at {date}. Drafts sit in the work queue until posted."), { date: formatDate(to || today, locale) })}</p>
        {(() => { const a = agedReceivables(documents, pack, to || today); return (
          <ul className="mt-2 space-y-1 text-sm">
            {[["Current", a.current], ["1-30 days overdue", a.d30],
              ["31-60 days overdue", a.d60], ["Over 60 days", a.d90plus]].map(([label, value]) => (
              <li key={label as string} className="flex">
                <span>{agedLabel(label as string)}</span><span className="money ms-auto">{money(value as bigint)}</span>
              </li>
            ))}
          </ul> ); })()}
        <h2 className="mt-4 text-sm font-semibold">{L("Aged payables")}</h2>
        {(() => { const a = agedPayables(documents, pack, to || today); return (
          <ul className="mt-2 space-y-1 text-sm">
            {[["Current", a.current], ["1-30 days overdue", a.d30],
              ["31-60 days overdue", a.d60], ["Over 60 days", a.d90plus]].map(([label, value]) => (
              <li key={label as string} className="flex">
                <span>{agedLabel(label as string)}</span><span className="money ms-auto">{money(value as bigint)}</span>
              </li>
            ))}
          </ul> ); })()}
        <h2 className="mt-4 text-sm font-semibold">{L("Tax summary")}</h2>
        {taxRows.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={L("Search tax codes")} value={taxSearch} onChange={setTaxSearch} />}
        <ul className="mt-2 space-y-1 text-sm">
          {cappedTax.visible.map((row) => (
            <li key={row.code} className="flex flex-wrap gap-x-3 gap-y-1">
              <span className="font-mono">{row.code}</span>
              <span className="text-ink-muted">{fill(L("net {amount}"), { amount: money(row.net) })}</span>
              <span className="text-ink-muted">{L("output")} <span className="money">{money(row.output)}</span></span><span className="text-ink-muted">{L("input")} <span className="money">{money(row.input)}</span></span><span className="ms-auto">{L("net payable")} <span className="money">{money(row.tax)}</span></span>
            </li>
          ))}
          {taxRows.length === 0 && <li className="text-ink-muted">{L("No coded tax lines in period.")}</li>}
        </ul>
        <ListCapNote capped={cappedTax} locale={locale} />
        <button className="mt-3 text-xs underline" onClick={() => {
          const asAt = entries.filter((e) => !to || e.date <= to);
          const csv = reportCsv([...balancesOf(asAt)].map(([account, amount]) => ({ account: localiseAccountLabel(locale, account), amount })), exponentFor(currency), [L("Account"), L("Amount")], locale);
          const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
          const a = document.createElement("a");
          a.href = url; a.download = "ledgink-trial-balance.csv"; a.click();
          URL.revokeObjectURL(url);
        }}>{to ? fill(L("Download trial balance CSV as at {date}"), { date: formatDate(to, locale) }) : L("Download trial balance CSV")}</button>
      </div>
      <div className="rounded-lg border border-hairline bg-paper-raised px-4 py-3 md:col-span-2">
        <h2 className="text-sm font-semibold">{panelTitle("Account ledger")}</h2>
        {ledgerAccounts.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={`${L("Search")} — ${L("Account")}`} value={ledgerSearch} onChange={setLedgerSearch} />}
        <div className="mt-2 flex flex-wrap gap-2">
          {cappedLedgerAccounts.visible.map((account) => (
            <button key={account} onClick={() => setLedgerAccount(account)}
              aria-pressed={ledgerAccount === account}
              className={`rounded-md border border-hairline px-2 py-0.5 text-xs hover:bg-accent-soft ${ledgerAccount === account ? "bg-accent-soft font-medium" : ""}`}>
              {localiseAccountLabel(locale, account)}
            </button>
          ))}
        </div>
        <ListCapNote capped={cappedLedgerAccounts} locale={locale} />
        {ledgerAccount && (
          <TrapDialog label={fill(L("Account drill {account}"), { account: localiseAccountLabel(locale, ledgerAccount) })} onClose={() => setLedgerAccount("")}
            className="fixed inset-y-0 end-0 z-40 w-[min(34rem,100vw)] overflow-y-auto border-s border-hairline bg-paper-raised p-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold">{localiseAccountLabel(locale, ledgerAccount)}</h3>
              <button className="ms-auto text-sm underline" onClick={() => setLedgerAccount("")}>{L("Close")}</button>
            </div>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-start text-xs text-ink-muted">
              <th>{L("Entry")}</th><th>{L("Date")}</th><th>{L("Description")}</th>
              <th className="text-end">{L("Debit")}</th><th className="text-end">{L("Credit")}</th><th className="text-end">{L("Balance")}</th>
            </tr></thead>
            <tbody>
              {capList(accountLedger(entries.filter((e) => !to || e.date <= to), ledgerAccount)).visible.map((row, i) => (
                <tr key={i} className="border-t border-hairline">
                  <td className="font-mono">#{row.seq}</td><td>{formatDate(row.date, locale)}</td><td><Bidi>{localiseMessage(locale, row.description)}</Bidi></td>
                  <td className="money">{row.debit ? money(row.debit) : ""}</td>
                  <td className="money">{row.credit ? money(row.credit) : ""}</td>
                  <td className="money">{money(row.running)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ListCapNote capped={capList(accountLedger(entries.filter((e) => !to || e.date <= to), ledgerAccount))} locale={locale} />
          </TrapDialog>
        )}
      </div>
      </div>
    </section>
  );
}

