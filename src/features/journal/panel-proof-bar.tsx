// SPDX-License-Identifier: Apache-2.0
import { t, type Locale } from "../../i18n/catalog";
import { formatMoney, proofTotals, type CurrencyCode } from "../../core/money";




export function ProofBar({ totals, currency, locale, valid, statusLabel = "Draft · Local" }: {
  totals: ReturnType<typeof proofTotals>; currency: CurrencyCode; locale: Locale; valid: boolean; statusLabel?: string;
}) {
  return (
    <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-10 mt-4 grid grid-cols-2 items-center gap-x-4 gap-y-1 md:bottom-3 md:flex md:flex-wrap md:gap-x-6 overflow-hidden rounded-lg border border-hairline bg-paper-raised px-4 py-3 shadow-md">
      <>
        {totals.balanced && (
          <span key="trace" aria-hidden className="trace-anim absolute inset-x-0 top-0 h-0.5 origin-left bg-proof-ok rtl:origin-right" />
        )}
      </>
      <span className="text-sm">{t(locale, "debit")} <strong className="money">{formatMoney(totals.debit, currency, locale)}</strong></span>
      <span className="text-sm">{t(locale, "credit")} <strong className="money">{formatMoney(totals.credit, currency, locale)}</strong></span>
      <span className={`text-sm ${totals.balanced ? "hidden md:inline" : ""}`}>{t(locale, "difference")} <strong className="money">{formatMoney(totals.difference, currency, locale)}</strong></span>
      <span aria-live="polite" className={`ms-auto inline-flex items-center gap-1.5 text-sm font-medium ${totals.balanced ? "text-proof-ok" : "text-proof-bad"}`}>
        {totals.debit === 0n && totals.credit === 0n ? (locale === "ur-PK" ? "خالی اندراج" : "Empty entry") : totals.balanced ? `✓ ${t(locale, "balanced")}` : `✕ ${t(locale, "unbalanced")}`}
      </span>
      <span className="text-xs text-ink-muted">{totals.debit === 0n && totals.credit === 0n ? (locale === "ur-PK" ? "ابھی کچھ پوسٹ نہیں" : "Nothing to post yet") : valid ? t(locale, "valid") : locale === "ur-PK" ? "توجہ درکار" : "Needs attention"} · {statusLabel}</span>
    </div>
  );
}

