// SPDX-License-Identifier: Apache-2.0

import { formatMoney, parseMoney, type CurrencyCode } from "../../core/money";
import type { PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { bankSummary, reconciliationReport, type BankLine } from "../../core/bank";
import { formatDate } from "../../core/dates";

export function BankPanel({ entries = [], lines, accounts, ledgerBalance, cashBalances = [], currency, locale, onImport, onCreateDraft, onCode }: {
  entries?: PostedEntry[]; lines: BankLine[]; accounts: string[]; ledgerBalance: bigint; cashBalances?: { account: string; balanceMinor: bigint }[]; currency: CurrencyCode; locale: string;
  onImport: (text: string) => void;
  onCreateDraft: (line: BankLine) => void;
  onCode: (line: BankLine, account: string) => void;
}) {
  const [text, setText] = useState("");
  const [codeAccounts, setCodeAccounts] = useState<Record<string, string>>({});
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const summary = bankSummary(lines, ledgerBalance);
  const [openingText, setOpeningText] = useState("");
  const openingParsed = openingText.trim() ? parseMoney(openingText, currency) : null;
  const openingMinor = openingParsed?.ok ? openingParsed.amountMinor : 0n;
  const report = reconciliationReport(lines, entries, "1010 Bank — Main", openingMinor);
  const matched = summary.matchedCount;
  return (
    <section aria-label={L("Bank reconciliation", "بینک ملان")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">
        {L("Bank reconciliation", "بینک ملان")}{" "}
        <span className="font-normal text-ink-muted">
          {lines.length ? ur ? `${lines.length} میں سے ${matched} ملے` : `${matched} of ${lines.length} matched` : L("import CSV, CAMT.053, MT940 or OFX", "CSV، CAMT.053، MT940 یا OFX درآمد کریں")}
        </span>
      </h2>
      {lines.length > 0 && <div className="mt-2 h-1.5 overflow-hidden rounded bg-paper" role="progressbar" aria-valuenow={Math.round(matched / lines.length * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={L("Matched percent", "ملے ہوئے فیصد")}><div className="h-full bg-[var(--brass)]" style={{ width: `${matched / lines.length * 100}%` }} /></div>}
      <div className="mt-2 grid gap-4 md:grid-cols-[55%_45%]">
        <div className="flex flex-wrap items-start gap-2">
        <label className="w-full max-w-xl text-xs text-ink-muted">{L("Paste statement (example format shown)", "اسٹیٹمنٹ چسپاں کریں (مثال فارمیٹ دکھایا گیا ہے)")}
        <textarea aria-label={L("Bank statement CSV", "بینک اسٹیٹمنٹ CSV")} rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={ur ? "صرف مثال:\nDate,Description,Amount\n23/12/2026,Client receipt,118000.00" : "Example only:\nDate,Description,Amount\n23/12/2026,Client receipt,118000.00"}
          className="w-full max-w-xl rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          title={!text.trim() ? L("Enter text first", "پہلے متن لکھیں") : undefined} disabled={!text.trim()}
          onClick={() => { onImport(text); setText(""); }}>{L("Import statement", "اسٹیٹمنٹ درآمد کریں")}</button>
        <label className="cursor-pointer rounded-md border border-hairline px-3 py-1 text-sm">
          {L("Choose statement file", "اسٹیٹمنٹ فائل منتخب کریں")}
          <input type="file" accept=".csv,.ofx,.qif,.xml,.sta,.mt940,text/csv,text/plain" className="sr-only"
            aria-label={L("Bank statement file", "بینک اسٹیٹمنٹ فائل")}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then(setText); e.target.value = ""; }} />
        </label>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">{L("Suggestions", "تجاویز")}</p>
          <p className="mt-1 text-sm text-ink-muted">
            {L("Rule, match and memory suggestions appear in Bank rules and Categorise below, with reasons. Nothing posts without your review.", "رول، ملان اور یادداشت کی تجاویز وجوہات کے ساتھ نیچے بینک رولز اور زمرہ بندی میں آتی ہیں۔ آپ کے جائزے کے بغیر کچھ پوسٹ نہیں ہوتا۔")}
          </p>
        </div>
      </div>
      {cashBalances.length > 0 && (
        <ul aria-label={L("Cash and bank balances", "نقدی اور بینک بیلنس")} className="mt-2 flex flex-wrap gap-2 text-sm">
          {cashBalances.map((c) => (
            <li key={c.account} className="rounded-lg border border-hairline px-3 py-1">
              {c.account} <span className="money font-medium">{money(c.balanceMinor)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
        {([[L("Statement total", "اسٹیٹمنٹ کل"), summary.statementMinor], [L("Ledger bank", "لیجر بینک"), summary.ledgerMinor],
          [L("Difference", "فرق"), summary.differenceMinor], [L("Unmatched total", "غیر ملا کل"), summary.unmatchedMinor]] as [string, bigint][]).map(([label, value]) => (
          <div key={label} className="rounded-lg border border-hairline px-3 py-2">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="money font-medium">{money(value)}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-lg border border-hairline px-3 py-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">{L("Reconciliation report", "ملان رپورٹ")}</p>
        <label className="mt-2 block text-xs text-ink-muted">{L("Statement opening balance", "اسٹیٹمنٹ ابتدائی بیلنس")}
          <input aria-label={L("Statement opening balance", "اسٹیٹمنٹ ابتدائی بیلنس")} inputMode="decimal" value={openingText}
            onChange={(e) => setOpeningText(e.target.value)} placeholder="0.00"
            className="ms-2 w-32 rounded-md border border-hairline bg-paper px-2 py-1 text-sm" />
        </label>
        {openingText.trim() && !openingParsed?.ok && <p className="mt-1 text-xs text-proof-bad">{L("Opening balance is not a valid amount; treating it as zero.", "ابتدائی بیلنس درست رقم نہیں؛ صفر سمجھا جا رہا ہے۔")}</p>}
        <dl className="mt-2 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
          {([[L("Statement balance", "اسٹیٹمنٹ بیلنس"), report.statementBalanceMinor],
            [L("Book balance", "کھاتہ بیلنس"), report.bookBalanceMinor],
            [ur ? `کلیئر شدہ (${report.clearedCount})` : `Cleared (${report.clearedCount})`, report.clearedMinor],
            [ur ? `غیر کلیئر اسٹیٹمنٹ (${report.unclearedStatementCount})` : `Uncleared statement (${report.unclearedStatementCount})`, report.unclearedStatementMinor],
            [ur ? `غیر کلیئر کھاتہ اندراجات (${report.unclearedBookCount})` : `Uncleared book entries (${report.unclearedBookCount})`, report.unclearedBookMinor],
            [L("Difference (book − statement)", "فرق (کھاتہ − اسٹیٹمنٹ)"), report.differenceMinor],
            [L("Explained by uncleared items", "غیر کلیئر اشیا سے واضح"), report.explainedMinor],
            [L("Unexplained", "غیر واضح"), report.unexplainedMinor]] as [string, bigint][]).map(([label, value]) => (
            <div key={label} className="rounded-md bg-paper-sunken px-2 py-1.5"><dt className="text-xs text-ink-muted">{label}</dt><dd className="money font-medium">{money(value)}</dd></div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-ink-muted" role="status">
          {report.reconciled
            ? L("Reconciled: every statement line and book entry has cleared, nothing unexplained.", "ملان مکمل: ہر اسٹیٹمنٹ لائن اور کھاتہ اندراج کلیئر ہے، کچھ غیر واضح نہیں۔")
            : report.unexplainedMinor !== 0n
              ? L("Not reconciled: a matched pair has different amounts on each side. Check the matched entries.", "ملان نامکمل: ایک ملے ہوئے جوڑے کی رقوم دونوں طرف مختلف ہیں۔ ملے ہوئے اندراجات دیکھیں۔")
              : L("Not reconciled yet: the whole difference is explained by uncleared items above. Clear them to finish.", "ابھی ملان نامکمل: پورا فرق اوپر غیر کلیئر اشیا سے واضح ہے۔ انہیں کلیئر کر کے مکمل کریں۔")}
        </p>
      </div>
      <p className="mt-2 text-sm text-ink-muted">
        {summary.unmatchedCount === 0 && lines.length
          ? L("All statement lines matched. Difference is ledger entries not on this statement, or opening balance.", "تمام اسٹیٹمنٹ لائنز مل گئیں۔ فرق وہ لیجر اندراجات ہیں جو اس اسٹیٹمنٹ میں نہیں، یا ابتدائی بیلنس ہے۔")
          : ur ? `${summary.unmatchedCount} غیر ملی لائنز کو جائزہ چاہیے۔ فرق لیجر بینک منفی اس اسٹیٹمنٹ کل ہے، اس لیے ابتدائی بیلنس اور اسٹیٹمنٹ مدت سے باہر اندراجات اسی میں ہیں۔` : `${summary.unmatchedCount} unmatched ${summary.unmatchedCount === 1 ? "line needs" : "lines need"} review. Difference is ledger bank minus this statement total, so opening balance and entries outside the statement period sit in it.`}
      </p>
      <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-ink-muted">
        {L("Triage queue · unmatched first · CSV, CAMT.053, MT940, OFX", "ترجیحی قطار · غیر ملے پہلے · CSV، CAMT.053، MT940، OFX")}
      </p>
      {lines.length === 0 && <p className="mt-1 text-sm text-ink-muted">{L("No bank lines yet. Paste or choose a statement above.", "ابھی کوئی بینک لائن نہیں۔ اوپر اسٹیٹمنٹ چسپاں یا منتخب کریں۔")}</p>}
      <ul className="mt-1 space-y-1 text-sm">
        {[...lines].sort((a, b) => Number(a.matchedEntrySeq !== null) - Number(b.matchedEntrySeq !== null)).map((line) => (
          <li key={line.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span className="text-ink-muted">{formatDate(line.date, locale)}</span>
            <span>{line.description}</span>
            <span className="money">{money(line.amountMinor)}</span>
            {line.matchedEntrySeq !== null
              ? <span className="text-xs text-proof-ok">{ur ? `ملا اندراج #${line.matchedEntrySeq}` : `Matched entry #${line.matchedEntrySeq}`}</span>
              : <span className="text-xs text-warning">{L("Unmatched", "غیر ملا")}</span>}
            {line.matchedEntrySeq === null && (
              <span className="ms-auto flex flex-wrap items-center gap-2">
                <AriaSelect label={ur ? `کوڈ کھاتہ ${line.description}` : `Code account ${line.description}`}
                  value={codeAccounts[line.id] ?? ""}
                  onChange={(value) => setCodeAccounts((prev) => ({ ...prev, [line.id]: value }))}
                  options={[{ value: "", label: L("Choose account", "کھاتہ منتخب کریں") }, ...accounts.map((a) => ({ value: a, label: a }))]} />
                <button className="text-xs font-medium underline" disabled={!codeAccounts[line.id]}
                  title={!codeAccounts[line.id] ? L("Choose an account first", "پہلے کھاتہ منتخب کریں") : undefined}
                  onClick={() => onCode(line, codeAccounts[line.id] ?? "")}>
                  {L("Code and post", "کوڈ کر کے پوسٹ کریں")}
                </button>
                <button className="text-xs underline" onClick={() => onCreateDraft(line)}>
                  {L("Create journal draft", "جرنل مسودہ بنائیں")}
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

