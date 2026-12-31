// SPDX-License-Identifier: Apache-2.0
import { makeL } from "../../i18n/catalog";
import { useState } from "react";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";
import { balancesByCurrency } from "../../core/reports";
import { checkBalanceAssertions, type BalanceAssertion } from "../../core/storage";
import { parseMoney } from "../../core/money";

export function TrialBalance({ entries, currency, locale }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string;
}) {
  const [filter, setFilter] = useState("");
  const [assertions, setAssertions] = useState<BalanceAssertion[]>(() => {
    try { return (JSON.parse(localStorage.getItem("ledgink.assertions") ?? "[]") as { account: string; date: string; expectedMinor: string }[])
      .map((a) => ({ ...a, expectedMinor: BigInt(a.expectedMinor) })); } catch { return []; }
  });
  const [assertAccount, setAssertAccount] = useState("");
  const [assertDate, setAssertDate] = useState("");
  const [assertAmount, setAssertAmount] = useState("");
  if (!entries.length) return null;
  const ur = locale === "ur-PK";
  const L = makeL(locale);
  const rows = [...accountBalances(entries)].sort(([a], [b]) => a.localeCompare(b))
    .filter(([account]) => !filter || account.toLowerCase().includes(filter.toLowerCase()));
  const debitTotal = rows.reduce((n, [, b]) => n + (b > 0n ? b : 0n), 0n);
  const creditTotal = rows.reduce((n, [, b]) => n + (b < 0n ? -b : 0n), 0n);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  return (
    <section aria-label={L("Trial balance", "ٹرائل بیلنس")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{L("Trial balance", "ٹرائل بیلنس")} <span className="font-normal text-ink-muted">{L("from posted entries", "پوسٹ شدہ اندراجات سے")}</span></h2>
      <label className="mt-2 block text-xs text-ink-muted">{L("Filter accounts", "کھاتے فلٹر کریں")}
        <input aria-label={L("Filter trial balance accounts", "ٹرائل بیلنس کھاتے فلٹر کریں")} value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="ms-2 rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" />
      </label>
      {balancesByCurrency(entries).size > 1 && (
        <p className="mt-2 text-xs text-ink-muted">{L("Currencies in these books, kept separate and never added together:", "ان کھاتوں میں کرنسیاں، الگ رکھی گئیں اور کبھی جمع نہیں کی گئیں:")} {[...balancesByCurrency(entries).keys()].join(", ")}</p>
      )}
      <div className="mt-3 border-t border-hairline pt-2">
        <p className="text-xs font-medium">{L("Balance assertions", "بیلنس تصدیق")}</p>
        <div className="mt-1 flex flex-wrap gap-2 text-xs">
          <input aria-label={L("Assertion account", "تصدیق کھاتہ")} placeholder="1010 Bank — Main" value={assertAccount} onChange={(e) => setAssertAccount(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" />
          <input aria-label={L("Assertion date", "تصدیق تاریخ")} type="date" value={assertDate} onChange={(e) => setAssertDate(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" />
          <input aria-label={L("Expected balance", "متوقع بیلنس")} placeholder="0.00" value={assertAmount} onChange={(e) => setAssertAmount(e.target.value)} className="w-28 rounded-md border border-hairline bg-paper-raised px-2 py-1" />
          <button className="rounded-md border border-hairline px-2 py-1" onClick={() => {
            const parsed = parseMoney(assertAmount, currency);
            if (!assertAccount.trim() || !assertDate || !parsed.ok) return;
            const next = [...assertions, { account: assertAccount.trim(), date: assertDate, expectedMinor: parsed.amountMinor }];
            setAssertions(next);
            localStorage.setItem("ledgink.assertions", JSON.stringify(next.map((a) => ({ ...a, expectedMinor: a.expectedMinor.toString() }))));
          }}>{L("Add assertion", "تصدیق شامل کریں")}</button>
        </div>
        <ul className="mt-1 space-y-1 text-xs">
          {checkBalanceAssertions(entries, assertions).map(({ assertion, actualMinor, ok }, i) => (
            <li key={i} className={ok ? "text-proof-ok" : "text-proof-bad"}>
              {ok ? "✓" : "✕"} {assertion.account} {L("at", "پر")} {assertion.date}: {L("expected", "متوقع")} <span className="money">{money(assertion.expectedMinor)}</span>, {L("actual", "اصل")} <span className="money">{money(actualMinor)}</span>
            </li>
          ))}
        </ul>
      </div>
      <table className="mt-2 table w-full table-fixed text-sm">
        <colgroup><col className="w-1/2" /><col className="w-1/4" /><col className="w-1/4" /></colgroup>
        <thead>
          <tr className="text-start text-xs text-ink-muted">
            <th scope="col" className="py-1 text-start font-medium">{L("Account", "کھاتہ")}</th>
            <th scope="col" className="py-1 text-end font-medium">{L("Debit", "ڈیبٹ")}</th>
            <th scope="col" className="py-1 text-end font-medium">{L("Credit", "کریڈٹ")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([account, balance]) => (
            <tr key={account} className="border-t border-hairline">
              <td className="truncate py-1 pe-4">{account}</td>
              <td className="money py-1 ps-4 text-end">{balance > 0n ? money(balance) : ""}</td>
              <td className="money py-1 ps-4 text-end">{balance < 0n ? money(-balance) : ""}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr className="border-t border-hairline"><td colSpan={3} className="py-1 text-ink-muted">{L("No accounts match the filter.", "کوئی کھاتہ فلٹر سے نہیں ملا۔")}</td></tr>
          )}
        </tbody>
        <tfoot>
          <tr className="border-t border-hairline font-semibold">
            <td className="py-1 pe-4">{L("Total", "کل")}</td>
            <td className="money py-1 ps-4 text-end">{money(debitTotal)}</td>
            <td className="money py-1 ps-4 text-end">{money(creditTotal)}</td>
          </tr>
        </tfoot>
      </table>
      <p className="mt-2 border-t border-hairline pt-2 text-xs text-ink-muted">
        {L("Debits equal credits across the ledger:", "پورے لیجر میں ڈیبٹ اور کریڈٹ برابر ہیں:")}{" "}
        {[...accountBalances(entries).values()].reduce((n, b) => n + b, 0n) === 0n ? L("yes, net zero", "ہاں، خالص صفر") : L("NO, investigate", "نہیں، جانچ کریں")}
      </p>
    </section>
  );
}
