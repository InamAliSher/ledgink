// SPDX-License-Identifier: Apache-2.0
import { fill, localiseAccountLabel, makeL } from "../../i18n/catalog";
import { formatList, formatUnit } from "../../core/dates";
import { pluralText } from "../../i18n/plurals";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { useState } from "react";
import {
  aiProposeOnly, cashflowScenarios, CHART_TEMPLATES,
  migrationPreview, type MigrationSource,
} from "../../core/setup-tools";

export function SetupToolsPanel({ locale = "en-AU", currency = "PKR" }: { locale?: string; currency?: CurrencyCode }) {
  const L = makeL(locale);
  const templateLabel = (name: string) => ({ soleTrader: L("Sole trader"), retail: L("retail"), services: L("services") } as Record<string, string>)[name] ?? name;
  const scenarioLabel = (name: string) => ({ base: L("base"), upside: L("upside"), downside: L("downside") } as Record<string, string>)[name] ?? name;
  const [template, setTemplate] = useState("soleTrader");
  const [source, setSource] = useState<MigrationSource>("xero");
  const [csv, setCsv] = useState("Date,Description,Amount\n2026-01-01,Sale,100");
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("");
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
      <textarea aria-label={L("Migration CSV")} value={csv} onChange={(e) => setCsv(e.target.value)}
        className="mt-1 w-full rounded-md border border-hairline px-2 py-1 text-sm" rows={3} /></label>
      <p className="text-sm">{fill(L("{preview}, mapped {mapped}, ready {ready}. Nothing imports without confirmation."), { preview: pluralText(locale, preview.rows, "setupPreviewRows"), mapped: formatList(preview.mapped.map((field) => ({ date: L("Date"), description: L("Description"), amount: L("Amount"), name: L("Name"), customer: L("Customer"), total: L("Total"), account: L("Account"), nominal: L("Nominal"), ledger: L("Ledger") } as Record<string, string>)[field] ?? field), locale) || L("none"), ready: preview.ready ? L("yes") : L("no") })}</p>
      
      <p className="text-sm">{fill(L("{weeks} cashflow example: {scenarios}"), { weeks: formatUnit(13, "week", locale, "long"), scenarios: formatList(scenarios.map((s) => `${scenarioLabel(s.name)} ${formatMoney(s.endingMinor ?? 0n, currency, locale)}`), locale, "unit") })}</p>
      <p className="text-sm">{fill(L("BYO-AI propose only: {account} ({reason}). Local key stays in this browser, never stored on a server, nothing posts."), { account: localiseAccountLabel(locale, proposal.account), reason: L(proposal.reason) })}</p>
      <p className="text-sm">{L("Sync merge order is deterministic and conflicts stay visible; money never uses last-write-wins.")}</p>
      
      <label className="mt-2 block text-sm">{L("Capture inbox camera")}
        <input type="file" accept="image/*" capture="environment" className="ms-2" />
      </label>
    <form className="mt-3" onSubmit={(e) => {
        e.preventDefault();
        if (!feedback.trim()) return;
        try {
          const prior = JSON.parse(localStorage.getItem("ledgink.feedback") ?? "[]") as string[];
          localStorage.setItem("ledgink.feedback", JSON.stringify([...prior, feedback.trim()]));
          setFeedbackStatus(L("Feedback saved in this browser."));
          setFeedback("");
        } catch { setFeedbackStatus(L("Feedback could not be saved in this browser.")); }
      }}>
        <label className="text-sm">{L("Feedback (local only)")}
          <input name="feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)}
            className="ms-2 rounded-md border border-hairline px-2 py-1" />
        </label>
        <button disabled={!feedback.trim()} className="ms-2 rounded-md border border-hairline px-2 py-1 text-sm">{L("Save feedback")}</button>
        {feedbackStatus && <p role="status" className="mt-1 text-sm">{feedbackStatus}</p>}
      </form>
    </section>
  );
}
