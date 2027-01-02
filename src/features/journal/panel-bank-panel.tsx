// SPDX-License-Identifier: Apache-2.0
import { capList, MAX_RENDERED_ROWS } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { ListSearch } from "../../ui/ListSearch";
import { fill, makeL, localiseMessage, matchesLocalisedText } from "../../i18n/catalog";

import { formatMoney, parseMoney, type CurrencyCode } from "../../core/money";
import type { PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";
import { Bidi } from "../../ui/Bidi";

import { bankSummary, MAX_BANK_IMPORT_CHARS, reconciliationReport, type BankLine } from "../../core/bank";
import { formatDate, formatNumber } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";

export function BankPanel({ entries = [], lines, accounts, bankAccount = "1010 Bank — Main", ledgerBalance, cashBalances = [], currency, locale, onImport, onCreateDraft, onCode }: {
  entries?: PostedEntry[]; lines: BankLine[]; accounts: string[]; bankAccount?: string; ledgerBalance: bigint; cashBalances?: { account: string; balanceMinor: bigint }[]; currency: CurrencyCode; locale: string;
  onImport: (text: string) => void;
  onCreateDraft: (line: BankLine) => void;
  onCode: (line: BankLine, account: string) => void;
}) {
  const [text, setText] = useState("");
  const [fileNote, setFileNote] = useState("");
  const [codeAccounts, setCodeAccounts] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const L = makeL(locale);
  const summary = bankSummary(lines, ledgerBalance);
  const [openingText, setOpeningText] = useState("");
  const openingParsed = openingText.trim() ? parseMoney(openingText, currency, locale) : null;
  const openingMinor = openingParsed?.ok ? openingParsed.amountMinor : 0n;
  const report = reconciliationReport(lines, entries, bankAccount, openingMinor);
  const matched = summary.matchedCount;
  const [cashSearch, setCashSearch] = useState("");
  const cappedCash = capList(cashBalances.filter((c) => matchesLocalisedText(locale, cashSearch, [c.account])));
  const cappedLines = capList([...lines].sort((a, b) => Number(a.matchedEntrySeq !== null) - Number(b.matchedEntrySeq !== null)));
  return (
    <section aria-label={L("Bank reconciliation")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">
        {L("Bank reconciliation")}{" "}
        <span className="font-normal text-ink-muted">
          {lines.length ? fill(L("{matched} of {total} matched"), { matched: formatNumber(matched, locale), total: formatNumber(lines.length, locale) }) : L("import CSV, CAMT.053, MT940 or OFX")}
        </span>
      </h2>
      {lines.length > 0 && <div className="mt-2 h-1.5 overflow-hidden rounded bg-paper" role="progressbar" aria-valuenow={Math.round(matched / lines.length * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={L("Matched percent")}><div className="h-full bg-[var(--brass)]" style={{ width: `${matched / lines.length * 100}%` }} /></div>}
      <details open={lines.length === 0} className="mt-2">
        <summary className="cursor-pointer text-sm font-medium">{L("Statement import")}</summary>
      <div className="mt-2 grid gap-4 md:grid-cols-[55%_45%]">
        <div className="flex flex-wrap items-start gap-2">
        <label className="w-full max-w-xl text-xs text-ink-muted">{L("Paste statement (example format shown)")}
        <textarea maxLength={MAX_BANK_IMPORT_CHARS} aria-label={L("Bank statement CSV")} rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={L("Example only:\nDate,Description,Amount\n23/12/2026,Client receipt,118000.00")}
          className="w-full max-w-xl rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
          title={!text.trim() ? L("Enter text first") : undefined} disabled={!text.trim()}
          onClick={() => { onImport(text); setText(""); }}>{L("Import statement")}</button>
        <label className="cursor-pointer rounded-md border border-hairline px-3 py-1 text-sm">
          {L("Choose statement file")}
          <input type="file" accept=".csv,.ofx,.qif,.xml,.sta,.mt940,text/csv,text/plain" className="sr-only"
            aria-label={L("Bank statement file")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && f.size > MAX_BANK_IMPORT_CHARS) {
                setFileNote("Statement file is too large to import here. Split the statement and import it in parts");
              } else if (f) {
                void f.text()
                  .then((value) => { setText(value.slice(0, MAX_BANK_IMPORT_CHARS)); setFileNote(""); })
                  .catch(() => setFileNote("Statement file could not be read. Nothing was imported; choose the file again."));
              }
              e.target.value = "";
            }} />
        </label>
        {fileNote && <p role="status" className="w-full text-sm text-proof-bad">{localiseMessage(locale, fileNote)}</p>}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">{L("Suggestions")}</p>
          <p className="mt-1 text-sm text-ink-muted">
            {L("Rule, match and memory suggestions appear in Bank rules and Categorise below, with reasons. Nothing posts without your review.")}
          </p>
        </div>
      </div>
      </details>
      {cashBalances.length > 0 && (
        <>
        {cashBalances.length > MAX_RENDERED_ROWS && <ListSearch locale={locale} label={L("Search cash and bank balances")} value={cashSearch} onChange={setCashSearch} />}
        <ul aria-label={L("Cash and bank balances")} className="mt-2 flex flex-wrap gap-2 text-sm">
          {cappedCash.visible.map((c) => (
            <li key={c.account} className="rounded-lg border border-hairline px-3 py-1">
              {c.account} <span className="money font-medium">{money(c.balanceMinor)}</span>
            </li>
          ))}
        </ul>
        <ListCapNote capped={cappedCash} locale={locale} />
        </>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
        {([[L("Statement total"), summary.statementMinor], [L("Ledger bank"), summary.ledgerMinor],
          [L("Difference"), summary.differenceMinor], [L("Unmatched total"), summary.unmatchedMinor]] as [string, bigint][]).map(([label, value]) => (
          <div key={label} className="rounded-lg border border-hairline px-3 py-2">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="money font-medium">{money(value)}</p>
          </div>
        ))}
      </div>
      <details className="mt-3 rounded-lg border border-hairline px-3 py-2">
        <summary className="cursor-pointer text-xs font-semibold uppercase tracking-widest text-ink-muted">{L("Reconciliation report")}</summary>
        <label className="mt-2 block text-xs text-ink-muted">{L("Statement opening balance")}
          <input maxLength={64} aria-label={L("Statement opening balance")} inputMode="decimal" autoComplete="off" value={openingText}
            onChange={(e) => setOpeningText(e.target.value)} placeholder="0.00"
            className="ms-2 w-32 rounded-md border border-hairline bg-paper px-2 py-1 text-sm" />
        </label>
        {openingText.trim() && !openingParsed?.ok && <p className="mt-1 text-xs text-proof-bad">{L("Opening balance is not a valid amount; treating it as zero.")}</p>}
        <dl className="mt-2 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
          {([[L("Statement balance"), report.statementBalanceMinor],
            [L("Book balance"), report.bookBalanceMinor],
            [fill(L("Cleared ({count})"), { count: formatNumber(report.clearedCount, locale) }), report.clearedMinor],
            [fill(L("Uncleared statement ({count})"), { count: formatNumber(report.unclearedStatementCount, locale) }), report.unclearedStatementMinor],
            [fill(L("Uncleared book entries ({count})"), { count: formatNumber(report.unclearedBookCount, locale) }), report.unclearedBookMinor],
            [L("Difference (book − statement)"), report.differenceMinor],
            [L("Explained by uncleared items"), report.explainedMinor],
            [L("Unexplained"), report.unexplainedMinor]] as [string, bigint][]).map(([label, value]) => (
            <div key={label} className="rounded-md bg-paper-sunken px-2 py-1.5"><dt className="text-xs text-ink-muted">{label}</dt><dd className="money font-medium">{money(value)}</dd></div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-ink-muted" role="status">
          {report.reconciled
            ? L("Reconciled: every statement line and book entry has cleared, nothing unexplained.")
            : report.unexplainedMinor !== 0n
              ? L("Not reconciled: a matched pair has different amounts on each side. Check the matched entries.")
              : L("Not reconciled yet: the whole difference is explained by uncleared items above. Clear them to finish.")}
        </p>
      </details>
      <p className="mt-2 text-sm text-ink-muted">
        {summary.unmatchedCount === 0 && lines.length
          ? L("All statement lines matched. Difference is ledger entries not on this statement, or opening balance.")
          : pluralText(locale, summary.unmatchedCount, "unmatchedReview")}
      </p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-ink-muted">
        {L("Triage queue · unmatched first · CSV, CAMT.053, MT940, OFX")}
      </p>
      {lines.length === 0 && <p className="mt-1 text-sm text-ink-muted">{L("No bank lines yet. Paste or choose a statement above.")}</p>}
      <ul className="mt-1 space-y-1 text-sm">
        {cappedLines.visible.map((line) => (
          <li key={line.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="text-ink-muted">{formatDate(line.date, locale)}</span>
            <span><Bidi>{localiseMessage(locale, line.description)}</Bidi></span>
            <span className="money">{money(line.amountMinor)}</span>
            {line.matchedEntrySeq !== null
              ? <span className="text-xs text-proof-ok">{fill(L("Matched entry #{seq}"), { seq: line.matchedEntrySeq })}</span>
              : <span className="text-xs text-warning">{L("Unmatched")}</span>}
            {line.matchedEntrySeq === null && (
              <span className="ms-auto flex flex-wrap items-center gap-2">
                <AriaSelect locale={locale} label={fill(L("Code account {description}"), { description: line.description })}
                  value={codeAccounts[line.id] ?? ""}
                  onChange={(value) => setCodeAccounts((prev) => ({ ...prev, [line.id]: value }))}
                  options={[{ value: "", label: L("Choose account") }, ...accounts.map((a) => ({ value: a, label: a }))]} />
                <button className="text-xs font-medium underline" disabled={!codeAccounts[line.id]}
                  title={!codeAccounts[line.id] ? L("Choose an account first") : undefined}
                  onClick={() => onCode(line, codeAccounts[line.id] ?? "")}>
                  {L("Code and post")}
                </button>
                <button className="text-xs underline" onClick={() => onCreateDraft(line)}>
                  {L("Create journal draft")}
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      <ListCapNote capped={cappedLines} locale={locale} />
    </section>
  );
}

