// SPDX-License-Identifier: Apache-2.0
import { t, type Locale } from "../../i18n/catalog";
import { formatMoney, proofTotals, type CurrencyCode } from "../../core/money";




export function ProofBar({ totals, currency, locale, valid, statusLabel = "Draft · Local" }: {
  totals: ReturnType<typeof proofTotals>; currency: CurrencyCode; locale: Locale; valid: boolean; statusLabel?: string;
}) {
  return (
    <div aria-live="polite" className="sticky bottom-3 z-10 mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 overflow-hidden rounded-lg border border-hairline bg-paper-raised px-4 py-3 shadow-md">
      <>
        {totals.balanced && (
          <span key="trace" aria-hidden className="trace-anim absolute inset-x-0 top-0 h-0.5 origin-left bg-proof-ok rtl:origin-right" />
        )}
      </>
      <span className="text-sm">{t(locale, "debit")} <strong className="money">{formatMoney(totals.debit, currency, locale)}</strong></span>
      <span className="text-sm">{t(locale, "credit")} <strong className="money">{formatMoney(totals.credit, currency, locale)}</strong></span>
      <span className="text-sm">{t(locale, "difference")} <strong className="money">{formatMoney(totals.difference, currency, locale)}</strong></span>
      <span className={`ms-auto inline-flex items-center gap-1.5 text-sm font-medium ${totals.balanced ? "text-proof-ok" : "text-proof-bad"}`}>
        {totals.debit === 0n && totals.credit === 0n ? "Empty entry" : totals.balanced ? `✓ ${t(locale, "balanced")}` : `✕ ${t(locale, "unbalanced")}`}
      </span>
      <span className="text-xs text-ink-muted">{valid ? "Valid" : "Needs attention"} · {statusLabel}</span>
    </div>
  );
}

