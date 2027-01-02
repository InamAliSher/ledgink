// SPDX-License-Identifier: Apache-2.0
import { capList, keyed } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { TrapDialog } from "../../ui/TrapDialog";
import { Bidi } from "../../ui/Bidi";
import {panelTitle, makeL, fill, localiseMessage, localiseAccountLabel, matchesLocalisedText } from "../../i18n/catalog";
import { formatMoney, proofTotals, type CurrencyCode } from "../../core/money";
import { formatDate, formatNumber } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";
import { verifyChain, type PostedEntry } from "../../core/ledger";
import { foldText } from "../../core/text-fold";
import type { PastePreview } from "../../core/paste";
import { useState } from "react";



export function PostedEntries({ entries, currency, locale, chainResult, setChainResult, onReverse }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string;
  chainResult: string; setChainResult: (v: string) => void;
  onReverse: (entry: PostedEntry) => void;
}) {
  const L = makeL(locale);
  const [query, setQuery] = useState("");
  if (!entries.length) return null;
  const q = query.trim();
  const filtered = q ? entries.filter((e) =>
    foldText(e.date).includes(foldText(q)) || String(e.seq) === foldText(q) ||
    e.lines.some((l) => matchesLocalisedText(locale, q,
      [l.account, localiseAccountLabel(locale, l.account), l.description, localiseMessage(locale, l.description)]))) : entries;
  const capped = capList(filtered);
  const visible = capped.visible;
  return (
        <section aria-label={L("Posted entries")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold">{panelTitle("Posted entries")}</h2>
            <button className="text-xs underline" onClick={() => {
              setChainResult("");
              void verifyChain(entries)
                .then((r) => setChainResult(r.ok ? pluralText(locale, entries.length, "chainVerified") : `Chain broken at entry ${r.brokenAtSeq}`))
                .catch(() => setChainResult("Hash chain could not be verified. Try again."));
            }}>{L("Verify hash chain")}</button>
            {chainResult && <span className="text-xs text-proof-ok">{localiseMessage(locale, chainResult)}</span>}
            <label className="ms-auto text-sm">{L("Search")} <input maxLength={200} type="search" autoComplete="off" aria-label={L("Search posted entries")} placeholder={L("Search account, description, date")}
              value={query} onChange={(e) => setQuery(e.target.value)}
              className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {visible.map((entry) => (
              <li key={entry.seq} className="flex flex-wrap items-center gap-x-3">
                <span className="font-mono">#{entry.seq}</span>
                <span className="text-ink-muted">{formatDate(entry.date, locale)}</span>
                <span>{localiseAccountLabel(locale, entry.lines[0]?.account ?? "")} · {pluralText(locale, entry.lines.length, "lines")}</span>
                {entry.lines[0]?.description && <span className="text-ink-muted">{localiseMessage(locale, entry.lines[0].description)}</span>}
                {entry.reversesSeq && <span className="text-ink-muted">{fill(L("reverses #{seq}"), { seq: entry.reversesSeq })}</span>}
                {(entry.attachments?.length ?? 0) > 0 && <span className="text-ink-muted">{pluralText(locale, entry.attachments.length, "attachments")}</span>}
                <span className="money">{formatMoney(proofTotals(entry.lines).debit, currency, locale)}</span>
                <span className="font-mono text-xs text-ink-muted" title={entry.hash}>{entry.hash.slice(0, 12)}…</span>
                <button aria-label={fill(L("Reverse entry {seq}"), { seq: entry.seq })} className="ms-auto text-xs underline" onClick={() => onReverse(entry)}>{L("Reverse")}</button>
              </li>
            ))}
          </ul>
          <ListCapNote capped={capped} locale={locale} />
          {visible.length === 0 && <p className="mt-2 text-sm text-ink-muted">{L("No entries match.")}</p>}
          <p className="mt-2 text-xs text-ink-muted">{L("Posted entries never edit. Corrections post as reversals, and every hash links to the one before it.")}</p>
        </section>
  );
}

export function PasteDialog({ preview, startRow, currency, locale, confirmErrors, onApply, onCancel }: {
  preview: PastePreview; startRow: number; currency: CurrencyCode; locale: string;
  confirmErrors: boolean; onApply: () => void; onCancel: () => void;
}) {
  const L = makeL(locale);
  const pastePreview = preview;
  const pasteConfirmErrors = confirmErrors;
  const focus = { r: startRow };
  const cappedRows = capList(pastePreview.rows);
  const cappedErrors = capList(pastePreview.rows.flatMap((r) => r.errors));
  return (
      
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={onCancel}>
          <TrapDialog label={L("Paste preview")} onClose={onCancel} className="max-h-[85dvh] w-[min(42rem,calc(100vw-2rem))] overflow-auto rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl">
            <h2 className="font-semibold">{L("Paste preview")}</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {pluralText(locale, pastePreview.rows.length, "pasteRowsFromRow", { row: formatNumber(focus.r + 1, locale) })}{" "}
              {pastePreview.errorCount ? pluralText(locale, pastePreview.errorCount, "cellErrors") : L("No errors.")}
            </p>
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-start text-xs text-ink-muted"><th>{L("Account")}</th><th>{L("Description")}</th><th>{L("Tax")}</th><th className="text-end">{L("Debit")}</th><th className="text-end">{L("Credit")}</th></tr></thead>
              <tbody>
                {keyed(cappedRows.visible, (row) => `${row.account} ${row.description} ${row.taxCode} ${row.debit} ${row.credit}`).map(({ item: row, key }) => (
                  <tr key={key} className="border-t border-hairline">
                    <td><Bidi>{row.account}</Bidi></td><td><Bidi>{row.description}</Bidi></td><td>{row.taxCode}</td>
                    <td className="money">{row.debit ? formatMoney(row.debit, currency, locale) : ""}</td>
                    <td className="money">{row.credit ? formatMoney(row.credit, currency, locale) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ListCapNote capped={cappedRows} locale={locale} />
            {keyed(cappedErrors.visible, (err) => err).map(({ item: err, key }) => (
              <p key={key} className="mt-1 text-sm text-proof-bad">{localiseMessage(locale, err)}</p>
            ))}
            <ListCapNote capped={cappedErrors} locale={locale} />
            <div className="mt-4 flex gap-2">
              <button autoFocus className="rounded-md bg-accent px-4 py-1 font-medium text-on-accent"
onClick={onApply}>{pastePreview.errorCount > 0 && !pasteConfirmErrors ? pluralText(locale, pastePreview.errorCount, "applyWithErrors") : L("Apply paste")}</button>
              <button className="rounded-md border border-hairline px-3 py-1" onClick={onCancel}>{L("Cancel")}</button>
            </div>
          </TrapDialog>
        </div>
  );
}

