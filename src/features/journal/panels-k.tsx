// SPDX-License-Identifier: Apache-2.0

import { formatMoney, type CurrencyCode } from "../../core/money";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { bankSummary, type BankLine } from "../../core/bank";

export function BankPanel({ lines, accounts, ledgerBalance, cashBalances = [], currency, locale, onImport, onCreateDraft, onCode }: {
  lines: BankLine[]; accounts: string[]; ledgerBalance: bigint; cashBalances?: { account: string; balanceMinor: bigint }[]; currency: CurrencyCode; locale: string;
  onImport: (text: string) => void;
  onCreateDraft: (line: BankLine) => void;
  onCode: (line: BankLine, account: string) => void;
}) {
  const [text, setText] = useState("");
  const [codeAccounts, setCodeAccounts] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const summary = bankSummary(lines, ledgerBalance);
  const matched = summary.matchedCount;
  return (
    <section aria-label="Bank reconciliation" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">
        Bank reconciliation{" "}
        <span className="font-normal text-ink-muted">
          {lines.length ? `${matched} of ${lines.length} matched` : "import CSV, CAMT.053, MT940 or OFX"}
        </span>
      </h2>
      {lines.length > 0 && <div className="mt-2 h-1.5 overflow-hidden rounded bg-paper" role="progressbar" aria-valuenow={Math.round(matched / lines.length * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Matched percent"><div className="h-full bg-[var(--brass)]" style={{ width: `${matched / lines.length * 100}%` }} /></div>}
      <div className="mt-2 grid gap-4 md:grid-cols-[55%_45%]">
        <div className="flex flex-wrap items-start gap-2">
        <label className="w-full max-w-xl text-xs text-ink-muted">Paste statement (example format shown)
        <textarea aria-label="Bank statement CSV" rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Example only:\nDate,Description,Amount\n23/12/2026,Client receipt,118000.00"}
          className="w-full max-w-xl rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          title={!text.trim() ? "Enter text first" : undefined} disabled={!text.trim()}
          onClick={() => { onImport(text); setText(""); }}>Import statement</button>
        <label className="cursor-pointer rounded-md border border-hairline px-3 py-1 text-sm">
          Choose statement file
          <input type="file" accept=".csv,.ofx,.qif,.xml,.sta,.mt940,text/csv,text/plain" className="sr-only"
            aria-label="Bank statement file"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then(setText); e.target.value = ""; }} />
        </label>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Suggestions</p>
          <p className="mt-1 text-sm text-ink-muted">
            Rule, match and memory suggestions appear in Bank rules and Categorise below,
            with reasons. Nothing posts without your review.
          </p>
        </div>
      </div>
      {cashBalances.length > 0 && (
        <ul aria-label="Cash and bank balances" className="mt-2 flex flex-wrap gap-2 text-sm">
          {cashBalances.map((c) => (
            <li key={c.account} className="rounded-lg border border-hairline px-3 py-1">
              {c.account} <span className="money font-medium">{money(c.balanceMinor)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
        {([["Statement total", summary.statementMinor], ["Ledger bank", summary.ledgerMinor],
          ["Difference", summary.differenceMinor], ["Unmatched total", summary.unmatchedMinor]] as [string, bigint][]).map(([label, value]) => (
          <div key={label} className="rounded-lg border border-hairline px-3 py-2">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="money font-medium">{money(value)}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-ink-muted">
        {summary.unmatchedCount === 0 && lines.length
          ? "All statement lines matched. Difference is ledger entries not on this statement, or opening balance."
          : `${summary.unmatchedCount} unmatched ${summary.unmatchedCount === 1 ? "line needs" : "lines need"} review. Difference is ledger bank minus this statement total, so opening balance and entries outside the statement period sit in it.`}
      </p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-ink-muted">
        Triage queue · unmatched first · CSV, CAMT.053, MT940, OFX
      </p>
      {lines.length === 0 && <p className="mt-1 text-sm text-ink-muted">No bank lines yet. Paste or choose a statement above.</p>}
      <ul className="mt-1 space-y-1 text-sm">
        {[...lines].sort((a, b) => Number(a.matchedEntrySeq !== null) - Number(b.matchedEntrySeq !== null)).map((line) => (
          <li key={line.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="text-ink-muted">{line.date}</span>
            <span>{line.description}</span>
            <span className="money">{money(line.amountMinor)}</span>
            {line.matchedEntrySeq !== null
              ? <span className="text-xs text-proof-ok">Matched entry #{line.matchedEntrySeq}</span>
              : <span className="text-xs text-warning">Unmatched</span>}
            {line.matchedEntrySeq === null && (
              <span className="ms-auto flex flex-wrap items-center gap-2">
                <AriaSelect label={`Code account ${line.description}`}
                  value={codeAccounts[line.id] ?? ""}
                  onChange={(value) => setCodeAccounts((prev) => ({ ...prev, [line.id]: value }))}
                  options={[{ value: "", label: "Choose account" }, ...accounts.map((a) => ({ value: a, label: a }))]} />
                <button className="text-xs font-medium underline" disabled={!codeAccounts[line.id]}
                  title={!codeAccounts[line.id] ? "Choose an account first" : undefined}
                  onClick={() => onCode(line, codeAccounts[line.id] ?? "")}>
                  Code and post
                </button>
                <button className="text-xs underline" onClick={() => onCreateDraft(line)}>
                  Create journal draft
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

