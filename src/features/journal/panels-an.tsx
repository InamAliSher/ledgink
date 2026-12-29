// SPDX-License-Identifier: Apache-2.0
import { formatMoney, type CurrencyCode } from "../../core/money";
import { accountBalances, type PostedEntry } from "../../core/ledger";




export function TrialBalance({ entries, currency, locale }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string;
}) {
  if (!entries.length) return null;
  return (

      
        <section aria-label="Trial balance" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <h2 className="text-sm font-semibold">Trial balance <span className="font-normal text-ink-muted">from posted entries</span></h2>
          <ul className="mt-2 space-y-1 text-sm">
            {[...accountBalances(entries)].sort(([a], [b]) => a.localeCompare(b)).map(([account, balance]) => (
              <li key={account} className="flex items-center gap-3">
                <span>{account}</span>
                <span className="money ms-auto">{balance < 0n ? `(${formatMoney(-balance, currency, locale)})` : formatMoney(balance, currency, locale)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 border-t border-hairline pt-2 text-xs text-ink-muted">
            Debits equal credits across the ledger:{" "}
            {[...accountBalances(entries).values()].reduce((n, b) => n + b, 0n) === 0n ? "yes, net zero" : "NO, investigate"}
          </p>
        </section>
  );
}

