// SPDX-License-Identifier: Apache-2.0
import { fill, localiseAccountLabel, localiseMessage, makeL } from "../../i18n/catalog";
import { formatList, formatNumber, formatUnit } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { useEffect, useState } from "react";
import {
  aiProposeOnly, cashflowScenarios, CHART_TEMPLATES,
  MAX_MIGRATION_PREVIEW_CHARS, MAX_MIGRATION_PREVIEW_ROWS, migrationPreview, type MigrationSource,
} from "../../core/setup-tools";
import {
  addFeedback, MAX_FEEDBACK_LENGTH, parseFeedback, parseSharedContent, removeFeedback,
  withoutSharedContent,
} from "../../core/share-feedback";
import { capList, keyed } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import { ListSearch } from "../../ui/ListSearch";
import { matchesLocalisedText } from "../../i18n/catalog";
import { readReceiptImage, RECEIPT_TEXT_KEY, RECEIPT_TOO_LARGE } from "../../core/receipt-ocr";
import { parseReceiptText } from "../../core/receipt";

export function SetupToolsPanel({ locale = "en-AU", currency = "PKR" }: { locale?: string; currency?: CurrencyCode }) {
  const L = makeL(locale);
  const templateLabel = (name: string) => ({ soleTrader: L("Sole trader"), retail: L("retail"), services: L("services") } as Record<string, string>)[name] ?? name;
  const scenarioLabel = (name: string) => ({ base: L("base"), upside: L("upside"), downside: L("downside") } as Record<string, string>)[name] ?? name;
  const [template, setTemplate] = useState("soleTrader");
  const [source, setSource] = useState<MigrationSource>("xero");
  const [csv, setCsv] = useState("Date,Description,Amount\n2026-01-01,Sale,100");
  const [shared] = useState(() => parseSharedContent(location.search));
  const [feedback, setFeedback] = useState(() => shared?.combined ?? "");
  const [feedbackSearch, setFeedbackSearch] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState(() =>
    shared ? "Shared content added below. Review it before saving." : "");
  const [savedFeedback, setSavedFeedback] = useState<string[]>(() => {
    try { return parseFeedback(localStorage.getItem("ledgink.feedback")); }
    catch { return []; }
  });
  const [captureStatus, setCaptureStatus] = useState("");
  const [capturedReceipt, setCapturedReceipt] = useState(false);
  useEffect(() => {
    if (!shared) return;
    history.replaceState(null, "", `${location.pathname}${withoutSharedContent(location.search)}${location.hash}`);
  }, [shared]);
  // Returns false instead of throwing on a storage failure, and only
  // updates the visible list once the write has landed, so the panel
  // never shows feedback as saved when it was not.
  const persistFeedback = (items: string[]): boolean => {
    try {
      localStorage.setItem("ledgink.feedback", JSON.stringify(items));
    } catch { return false; }
    setSavedFeedback(items);
    return true;
  };
  const captureReceipt = async (file: File) => {
    setCapturedReceipt(false);
    setCaptureStatus("Reading locally with on-device OCR…");
    try {
      const text = await readReceiptImage(file);
      if (!text.trim()) { setCaptureStatus("No text found in image."); return; }
      // The stash is best-effort and separate from OCR: a storage
      // failure here must not be reported as an unreadable image.
      try {
        sessionStorage.setItem(RECEIPT_TEXT_KEY, text);
      } catch {
        setCaptureStatus("Receipt text read, but it could not be kept for the receipt draft. Paste it in Bills instead.");
        return;
      }
      const draft = parseReceiptText(text);
      setCaptureStatus(draft.vendor || draft.total
        ? "Receipt text captured. Open the receipt draft to review it."
        : "Text read locally. Check vendor, date and total before drafting.");
      setCapturedReceipt(true);
    } catch (err) {
      setCaptureStatus(err instanceof Error && err.message === RECEIPT_TOO_LARGE
        ? RECEIPT_TOO_LARGE
        : "Could not read that image locally. Paste OCR text instead.");
    }
  };
  const preview = migrationPreview(source, csv);
  const scenarios = cashflowScenarios(100000n, 10000n);
  const proposal = aiProposeOnly("monthly rent");
  return (
    <section aria-label={L("Setup and tools")} className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{L("Setup wizard and tools")}</h2>
      <div className="mt-2 text-sm"><strong>{L("Sync: encrypted file first, relay optional.")}</strong> {L("Passphrase never leaves this device.")} <strong>{L("Help centre.")}</strong> {L("Tour: Dashboard, Journal Alt+B balance, Invoices create, Bank triage, Reports drill. Empty states tell the next job. Recent work: seeded demo, encrypted sync file, complete work queue.")}</div>
      <ol className="mt-2 list-decimal ps-5 text-sm">
        <li>{fill(L("Choose chart template: {templates}"), { templates: formatList(Object.keys(CHART_TEMPLATES).map(templateLabel), locale) })}</li>
        <li>{L("Preview migration mapping before import")}</li>
        <li>{L("Capture receipts by camera or share target")}</li>
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.keys(CHART_TEMPLATES).map((name) => (
          <button key={name} className="rounded-md border border-hairline px-2 py-1 text-sm"
            onClick={() => setTemplate(name)}>{templateLabel(name)}</button>
        ))}
      </div>
      <p className="mt-2 text-sm">{fill(L("{template}: {accounts}"), { template: templateLabel(template), accounts: formatList(CHART_TEMPLATES[template]!.map((a) => localiseAccountLabel(locale, `${a.code} ${a.name}`)), locale, "unit") })}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(["xero", "qbo", "zoho", "wave", "myob", "sage", "tally"] as MigrationSource[]).map((name) => (
          <button key={name} className="rounded-md border border-hairline px-2 py-1 text-sm"
            onClick={() => setSource(name)}>{{ xero: "Xero", qbo: "QuickBooks Online", zoho: "Zoho", wave: "Wave", myob: "MYOB", sage: "Sage", tally: "Tally" }[name]}</button>
        ))}
      </div>
      <label className="mt-2 block text-sm">{L("Migration CSV (example shown, replace with yours)")}
      <textarea maxLength={MAX_MIGRATION_PREVIEW_CHARS} aria-label={L("Migration CSV")} value={csv} onChange={(e) => setCsv(e.target.value.slice(0, MAX_MIGRATION_PREVIEW_CHARS))}
        className="mt-1 w-full rounded-md border border-hairline px-2 py-1 text-sm" rows={3} /></label>
      <p className="text-sm">{fill(L("{preview}, mapped {mapped}, ready {ready}. Nothing imports without confirmation."), { preview: pluralText(locale, preview.rows, "setupPreviewRows"), mapped: formatList(preview.mapped.map((field) => ({ date: L("Date"), description: L("Description"), amount: L("Amount"), name: L("Name"), customer: L("Customer"), total: L("Total"), account: L("Account"), nominal: L("Nominal"), ledger: L("Ledger") } as Record<string, string>)[field] ?? field), locale) || L("none"), ready: preview.ready ? L("yes") : L("no") })}{preview.truncated ? ` ${fill(L("Preview limited to the first {value} rows"), { value: formatNumber(MAX_MIGRATION_PREVIEW_ROWS, locale) })}` : ""}</p>
      
      <p className="text-sm">{fill(L("{weeks} cashflow example: {scenarios}"), { weeks: formatUnit(13, "week", locale, "long"), scenarios: formatList(scenarios.map((s) => `${scenarioLabel(s.name)} ${formatMoney(s.endingMinor ?? 0n, currency, locale)}`), locale, "unit") })}</p>
      <p className="text-sm">{fill(L("BYO-AI propose only: {account} ({reason}). Local key stays in this browser, never stored on a server, nothing posts."), { account: localiseAccountLabel(locale, proposal.account), reason: L(proposal.reason) })}</p>
      <p className="text-sm">{L("Sync merge order is deterministic and conflicts stay visible; money never uses last-write-wins.")}</p>
      
      <label className="mt-2 block text-sm">{L("Capture inbox camera")}
        <input type="file" accept="image/*" capture="environment" className="ms-2"
          aria-label={L("Capture inbox camera")}
          onChange={(e) => { const file = e.target.files?.[0]; if (file) void captureReceipt(file); e.target.value = ""; }} />
      </label>
      {captureStatus && <p role="status" className="mt-1 text-sm">{localiseMessage(locale, captureStatus)}</p>}
      {capturedReceipt && (
        <button className="mt-2 rounded-md border border-hairline px-2 py-1 text-sm"
          onClick={() => { location.hash = "#/bills"; }}>{L("Open receipt draft")}</button>
      )}
    <form className="mt-3" onSubmit={(e) => {
        e.preventDefault();
        if (!feedback.trim()) return;
        if (persistFeedback(addFeedback(savedFeedback, feedback))) {
          setFeedbackStatus(L("Feedback saved in this browser."));
          setFeedback("");
        } else setFeedbackStatus(L("Feedback could not be saved in this browser."));
      }}>
        <label className="text-sm">{L("Feedback (local only)")}
          <input maxLength={MAX_FEEDBACK_LENGTH} name="feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)}
            className="ms-2 rounded-md border border-hairline px-2 py-1" />
        </label>
        <button disabled={!feedback.trim()} className="ms-2 rounded-md border border-hairline px-2 py-1 text-sm">{L("Save feedback")}</button>
        {feedbackStatus && <p role="status" className="mt-1 text-sm">{localiseMessage(locale, feedbackStatus)}</p>}
      </form>
      <h3 className="mt-3 text-sm font-semibold">{L("Saved feedback")}</h3>
      {savedFeedback.length > 20 && <ListSearch locale={locale} label={`${L("Search")} — ${L("Saved feedback")}`} value={feedbackSearch} onChange={setFeedbackSearch} />}
      {savedFeedback.length ? (
        <ul className="mt-1 space-y-1 text-sm">
          {keyed(capList(savedFeedback.map((item, index) => ({ item, index })).filter(({ item }) => matchesLocalisedText(locale, feedbackSearch, [item])), 20).visible, ({ item }) => item).map(({ item: { item, index }, key }) => (
            <li key={key} className="flex items-start gap-2">
              <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{item}</span>
              <button className="rounded-md border border-hairline px-2 py-0.5 text-sm"
                aria-label={fill(L("Delete feedback: {value}"), { value: item })}
                onClick={() => {
                  setFeedbackStatus(persistFeedback(removeFeedback(savedFeedback, index))
                    ? L("Feedback deleted.")
                    : L("Feedback could not be saved in this browser."));
                }}>{L("Delete")}</button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1 text-sm text-ink-muted">{L("No saved feedback yet.")}</p>}
      <ListCapNote capped={capList(savedFeedback.filter((item) => matchesLocalisedText(locale, feedbackSearch, [item])), 20)} locale={locale} />
    </section>
  );
}
