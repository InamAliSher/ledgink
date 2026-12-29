// SPDX-License-Identifier: Apache-2.0
import { t, type Locale } from "../../i18n/catalog";
import { panelTitle } from "../../i18n/catalog";
import { formatMoney, proofTotals, type CurrencyCode } from "../../core/money";
import { accountBalances, verifyChain, type PostedEntry } from "../../core/ledger";
import type { PastePreview } from "../../core/paste";
import { useState } from "react";



export function PostedEntries({ entries, currency, locale, chainResult, setChainResult, onReverse }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string;
  chainResult: string; setChainResult: (v: string) => void;
  onReverse: (entry: PostedEntry) => void;
}) {
  const [query, setQuery] = useState("");
  if (!entries.length) return null;
  const q = query.trim().toLowerCase();
  const visible = q ? entries.filter((e) =>
    e.date.includes(q) || String(e.seq) === q ||
    e.lines.some((l) => l.account.toLowerCase().includes(q) || l.description.toLowerCase().includes(q))) : entries;
  return (
        <section aria-label="Posted entries" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold">{panelTitle("Posted entries")}</h2>
            <button className="text-xs underline" onClick={() => {
              void verifyChain(entries).then((r) =>
                setChainResult(r.ok ? `Chain verified: ${entries.length} entries, hashes link` : `Chain broken at entry ${r.brokenAtSeq}`));
            }}>Verify hash chain</button>
            {chainResult && <span className="text-xs text-proof-ok">{chainResult}</span>}
            <label className="ms-auto text-sm">Search <input aria-label="Search posted entries" placeholder="Search account, description, date"
              value={query} onChange={(e) => setQuery(e.target.value)}
              className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {visible.map((entry) => (
              <li key={entry.seq} className="flex flex-wrap items-center gap-x-3">
                <span className="font-mono">#{entry.seq}</span>
                <span className="text-ink-muted">{entry.date}</span>
                <span>{entry.lines[0]?.account} · {entry.lines.length} lines</span>
                {entry.reversesSeq && <span className="text-ink-muted">reverses #{entry.reversesSeq}</span>}
                {(entry.attachments?.length ?? 0) > 0 && <span className="text-ink-muted">{entry.attachments.length} attachment{entry.attachments.length > 1 ? "s" : ""}</span>}
                <span className="money">{formatMoney(proofTotals(entry.lines).debit, currency, locale)}</span>
                <span className="font-mono text-xs text-ink-muted" title={entry.hash}>{entry.hash.slice(0, 12)}…</span>
                <button aria-label={`Reverse entry ${entry.seq}`} className="ms-auto text-xs underline" onClick={() => onReverse(entry)}>Reverse</button>
              </li>
            ))}
          </ul>
          {visible.length === 0 && <p className="mt-2 text-sm text-ink-muted">No entries match.</p>}
          <p className="mt-2 text-xs text-ink-muted">Posted entries never edit. Corrections post as reversals, and every hash links to the one before it.</p>
        </section>
  );
}

export function PasteDialog({ preview, startRow, currency, locale, confirmErrors, onApply, onCancel }: {
  preview: PastePreview; startRow: number; currency: CurrencyCode; locale: string;
  confirmErrors: boolean; onApply: () => void; onCancel: () => void;
}) {
  const pastePreview = preview;
  const pasteConfirmErrors = confirmErrors;
  const focus = { r: startRow };
  return (
      
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={onCancel}>
          <div role="dialog" aria-label="Paste preview" className="max-h-[85dvh] w-[min(42rem,calc(100vw-2rem))] overflow-auto rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-semibold">Paste preview</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {pastePreview.rows.length} rows from row {focus.r + 1}.
              {pastePreview.errorCount ? ` ${pastePreview.errorCount} cell errors, shown below. Nothing applies until you confirm.` : " No errors."}
            </p>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-start text-xs text-ink-muted"><th>Account</th><th>Description</th><th>Tax</th><th className="text-end">Debit</th><th className="text-end">Credit</th></tr></thead>
              <tbody>
                {pastePreview.rows.map((row, i) => (
                  <tr key={i} className="border-t border-hairline">
                    <td>{row.account}</td><td>{row.description}</td><td>{row.taxCode}</td>
                    <td className="money">{row.debit ? formatMoney(row.debit, currency, locale) : ""}</td>
                    <td className="money">{row.credit ? formatMoney(row.credit, currency, locale) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pastePreview.rows.flatMap((r) => r.errors).map((err, i) => (
              <p key={i} className="mt-1 text-sm text-proof-bad">{err}</p>
            ))}
            <div className="mt-4 flex gap-2">
              <button autoFocus className="rounded-md bg-accent px-4 py-1 font-medium text-on-accent"
onClick={onApply}>{pastePreview.errorCount > 0 && !pasteConfirmErrors ? `Apply with ${pastePreview.errorCount} errors?` : "Apply paste"}</button>
              <button className="rounded-md border border-hairline px-3 py-1" onClick={onCancel}>Cancel</button>
            </div>
          </div>
        </div>
  );
}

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

export function HelpDialog({ onClose }: { onClose: () => void }) {
  const setHelp = (_v: boolean) => onClose();
  return (
      
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={() => setHelp(false)}>
          <div role="dialog" aria-label="Keyboard shortcuts" className="w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-semibold">Keyboard shortcuts</h2>
            <dl className="mt-3 space-y-1 text-sm">
              {[["Arrows / Tab", "Move between cells"], ["Type / Enter / F2", "Edit cell"], ["Enter (editing)", "Commit, move down"], ["Tab (editing)", "Commit, move next"], ["Esc", "Cancel edit"], ["Alt+B", "Fill balancing amount on this line"], ["Alt+D", "Duplicate line"], ["Alt+C", "Create account from typed text"], ["Alt+Enter", "Add line below"], ["Alt+T", "Add tax lines from pack"], ["Ctrl+V", "Paste rows with preview"], ["F8", "Jump to next error"], ["Ctrl+Z / Ctrl+Y", "Undo / redo"], ["Delete", "Clear cell"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="font-mono text-xs">{k}</dt><dd className="text-ink-muted">{v}</dd></div>
              ))}
            </dl>
            <button autoFocus className="mt-4 rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setHelp(false)}>Close</button>
          </div>
        </div>
  );
}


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

