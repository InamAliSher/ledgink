// SPDX-License-Identifier: Apache-2.0
import { makeL } from "../../i18n/catalog";
import { useState } from "react";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";

export function TrialBalance({ entries, currency, locale }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string;
}) {
  const [filter, setFilter] = useState("");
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
