// SPDX-License-Identifier: Apache-2.0
import { capList, keyed } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { compareDisplayNames, fill, makeL, localiseAccountLabel, matchesLocalisedText } from "../../i18n/catalog";
import { useState } from "react";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";
import { balancesByCurrency } from "../../core/reports";
import { assertionsKeyFor, checkBalanceAssertions, LEGACY_ASSERTIONS_KEY, parseAssertions, serializeAssertions, type BalanceAssertion } from "../../core/storage";
import { parseMoney } from "../../core/money";
import { formatDate, formatList, MIN_INPUT_DATE, MAX_INPUT_DATE } from "../../core/dates";

export function TrialBalance({ entries, currency, locale, company = "" }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string; company?: string;
}) {
  const L = makeL(locale);
  const [filter, setFilter] = useState("");
  const [assertions, setAssertions] = useState<BalanceAssertion[]>(() => {
    try {
      const key = assertionsKeyFor(company);
      const scoped = localStorage.getItem(key);
      if (scoped !== null) return parseAssertions(scoped);
      // Legacy assertions were stored unscoped; adopt them once into
      // the active company instead of showing them in every company.
      const legacy = localStorage.getItem(LEGACY_ASSERTIONS_KEY);
      if (legacy === null) return [];
      const adopted = parseAssertions(legacy);
      try {
        localStorage.setItem(key, serializeAssertions(adopted));
        localStorage.removeItem(LEGACY_ASSERTIONS_KEY);
      } catch { /* keep legacy copy if the move cannot be saved */ }
      return adopted;
    } catch { return []; }
  });
  const [assertAccount, setAssertAccount] = useState("");
  const [assertDate, setAssertDate] = useState("");
  const [assertAmount, setAssertAmount] = useState("");
  const [assertNote, setAssertNote] = useState("");
  if (!entries.length) return null;
  const rows = [...accountBalances(entries)]
    .sort(([a], [b]) => compareDisplayNames(locale)(localiseAccountLabel(locale, a), localiseAccountLabel(locale, b)))
    .filter(([account]) => matchesLocalisedText(locale, filter, [account, localiseAccountLabel(locale, account)]));
  const debitTotal = rows.reduce((n, [, b]) => n + (b > 0n ? b : 0n), 0n);
  const creditTotal = rows.reduce((n, [, b]) => n + (b < 0n ? -b : 0n), 0n);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const cappedRows = capList(rows);
  const cappedAssertions = capList(checkBalanceAssertions(entries, assertions));
  return (
    <section aria-label={L("Trial balance")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{L("Trial balance")} <span className="font-normal text-ink-muted">{L("from posted entries")}</span></h2>
      <label className="mt-2 block text-xs text-ink-muted">{L("Filter accounts")}
        <input maxLength={200} type="search" autoComplete="off" aria-label={L("Filter trial balance accounts")} value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="ms-2 rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" />
      </label>
      {balancesByCurrency(entries).size > 1 && (
        <p className="mt-2 text-xs text-ink-muted">{L("Currencies in these books, kept separate and never added together:")} {formatList([...balancesByCurrency(entries).keys()], locale)}</p>
      )}
      <div className="mt-3 border-t border-hairline pt-2">
        <p className="text-xs font-medium">{L("Balance assertions")}</p>
        <div className="mt-1 flex flex-wrap gap-2 text-xs">
          <input maxLength={200} aria-label={L("Assertion account")} placeholder={L("Example only: 1010 Bank — Main")} value={assertAccount} onChange={(e) => setAssertAccount(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" />
          <input aria-label={L("Assertion date")} type="date" min={MIN_INPUT_DATE} max={MAX_INPUT_DATE} lang={locale} value={assertDate} onChange={(e) => setAssertDate(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" />
          <input maxLength={64} inputMode="decimal" autoComplete="off" aria-label={L("Expected balance")} placeholder="0.00" value={assertAmount} onChange={(e) => setAssertAmount(e.target.value)} className="w-28 rounded-md border border-hairline bg-paper-raised px-2 py-1" />
          <button className="rounded-md border border-hairline px-2 py-1" onClick={() => {
            const parsed = parseMoney(assertAmount, currency, locale);
            if (!assertAccount.trim() || !assertDate || !parsed.ok) return;
            const next = parseAssertions(serializeAssertions(
              [...assertions, { account: assertAccount.trim(), date: assertDate, expectedMinor: parsed.amountMinor }]));
            // Write first: an assertion that cannot be saved is not
            // shown as kept, and the failure is announced localised.
            try {
              localStorage.setItem(assertionsKeyFor(company), serializeAssertions(next));
              setAssertions(next); setAssertNote("");
            } catch {
              setAssertNote(L("Not saved on this device. Storage is full or unavailable; this change will be lost on reload."));
            }
          }}>{L("Add assertion")}</button>
        </div>
        {assertNote && <p role="status" className="mt-1 text-xs text-proof-bad">{assertNote}</p>}
        <ul className="mt-1 space-y-1 text-xs">
          {keyed(cappedAssertions.visible, ({ assertion }) => [assertion.account, assertion.date, assertion.expectedMinor].join(" ")).map(({ item: { assertion, actualMinor, ok }, key }) => (
            <li key={key} className={ok ? "text-proof-ok" : "text-proof-bad"}>
              {ok ? "✓" : "✕"} {fill(L("{account} at {date}: expected {expected}, actual {actual}"), { account: assertion.account, date: formatDate(assertion.date, locale), expected: money(assertion.expectedMinor), actual: money(actualMinor) })}
            </li>
          ))}
        </ul>
        <ListCapNote capped={cappedAssertions} locale={locale} />
      </div>
      <table className="mt-2 table w-full table-fixed text-sm">
        <colgroup><col className="w-1/2" /><col className="w-1/4" /><col className="w-1/4" /></colgroup>
        <thead>
          <tr className="text-start text-xs text-ink-muted">
            <th scope="col" className="py-1 text-start font-medium">{L("Account")}</th>
            <th scope="col" className="py-1 text-end font-medium">{L("Debit")}</th>
            <th scope="col" className="py-1 text-end font-medium">{L("Credit")}</th>
          </tr>
        </thead>
        <tbody>
          {cappedRows.visible.map(([account, balance]) => (
            <tr key={account} className="border-t border-hairline">
              <td className="truncate py-1 pe-4">{localiseAccountLabel(locale, account)}</td>
              <td className="money py-1 ps-4 text-end">{balance > 0n ? money(balance) : ""}</td>
              <td className="money py-1 ps-4 text-end">{balance < 0n ? money(-balance) : ""}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr className="border-t border-hairline"><td colSpan={3} className="py-1 text-ink-muted">{L("No accounts match the filter.")}</td></tr>
          )}
        </tbody>
        <tfoot>
          <tr className="border-t border-hairline font-semibold">
            <td className="py-1 pe-4">{L("Total")}</td>
            <td className="money py-1 ps-4 text-end">{money(debitTotal)}</td>
            <td className="money py-1 ps-4 text-end">{money(creditTotal)}</td>
          </tr>
        </tfoot>
      </table>
      <ListCapNote capped={cappedRows} locale={locale} />
      <p className="mt-2 border-t border-hairline pt-2 text-xs text-ink-muted">
        {L("Debits equal credits across the ledger:")}{" "}
        {[...accountBalances(entries).values()].reduce((n, b) => n + b, 0n) === 0n ? L("yes, net zero") : L("NO, investigate")}
      </p>
    </section>
  );
}
