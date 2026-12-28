// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";
import {
  aiProposeOnly, cashflowScenarios, CHART_TEMPLATES,
  migrationPreview, type MigrationSource,
} from "../../core/closable";

export function ClosablePanel() {
  const [template, setTemplate] = useState("soleTrader");
  const [source, setSource] = useState<MigrationSource>("xero");
  const [csv, setCsv] = useState("Date,Description,Amount\n2026-01-01,Sale,100");
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const preview = migrationPreview(source, csv);
  const scenarios = cashflowScenarios(100000n, 10000n);
  const proposal = aiProposeOnly("monthly rent");
  return (
    <section aria-label="Setup and tools" className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">Setup wizard and tools</h2>
      <div className="mt-2 text-sm"><strong>Sync: encrypted file first, relay optional.</strong> Passphrase never leaves this device. <strong>Help centre.</strong> Tour: Dashboard, Journal
      Alt+B balance, Invoices create, Bank triage, Reports drill. Empty states tell
      the next job. Recent work: seeded demo, encrypted sync file, complete work queue.</div>
      <ol className="mt-2 list-decimal ps-5 text-sm">
        <li>Choose chart template: {Object.keys(CHART_TEMPLATES).join(", ")}</li>
        <li>Preview migration mapping before import</li>
        <li>Capture receipts by camera or share target</li>
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.keys(CHART_TEMPLATES).map((name) => (
          <button key={name} className="rounded-md border border-hairline px-2 py-1 text-sm"
            onClick={() => setTemplate(name)}>{name === "soleTrader" ? "Sole trader" : name}</button>
        ))}
      </div>
      <p className="mt-2 text-sm">{template === "soleTrader" ? "Sole trader" : template}: {CHART_TEMPLATES[template]!.map((a) => `${a.code} ${a.name}`).join(" · ")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(["xero", "qbo", "zoho", "wave", "myob", "sage", "tally"] as MigrationSource[]).map((name) => (
          <button key={name} className="rounded-md border border-hairline px-2 py-1 text-sm"
            onClick={() => setSource(name)}>{{ xero: "Xero", qbo: "QuickBooks Online", zoho: "Zoho", wave: "Wave", myob: "MYOB", sage: "Sage", tally: "Tally" }[name]}</button>
        ))}
      </div>
      <label className="mt-2 block text-sm">Migration CSV (example shown, replace with yours)
      <textarea aria-label="Migration CSV" value={csv} onChange={(e) => setCsv(e.target.value)}
        className="mt-1 w-full rounded-md border border-hairline px-2 py-1 text-sm" rows={3} /></label>
      <p className="text-sm">Preview: {preview.rows} rows, mapped {preview.mapped.join(", ") || "none"},
        ready {preview.ready ? "yes" : "no"}. Nothing imports without confirmation.</p>
      
      <p className="text-sm">13-week cashflow example: {scenarios.map((s) => `${s.name} ${(Number(s.endingMinor) / 100).toLocaleString()}`).join(" · ")}</p>
      <p className="text-sm">BYO-AI propose only: {proposal.account} ({proposal.reason}).
        Local key stays in this browser, never stored on a server, nothing posts.</p>
      <p className="text-sm">Sync merge order is deterministic and conflicts stay visible; money never uses last-write-wins.</p>
      
      <label className="mt-2 block text-sm">Capture inbox camera
        <input type="file" accept="image/*" capture="environment" className="ms-2" />
      </label>
    <form className="mt-3" onSubmit={(e) => {
        e.preventDefault();
        if (!feedback.trim()) return;
        try {
          const prior = JSON.parse(localStorage.getItem("ledgink.feedback") ?? "[]") as string[];
          localStorage.setItem("ledgink.feedback", JSON.stringify([...prior, feedback.trim()]));
          setFeedbackStatus("Feedback saved in this browser.");
          setFeedback("");
        } catch { setFeedbackStatus("Feedback could not be saved in this browser."); }
      }}>
        <label className="text-sm">Feedback (local only)
          <input name="feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)}
            className="ms-2 rounded-md border border-hairline px-2 py-1" />
        </label>
        <button disabled={!feedback.trim()} className="ms-2 rounded-md border border-hairline px-2 py-1 text-sm disabled:opacity-50">Save feedback</button>
        {feedbackStatus && <p role="status" className="mt-1 text-sm">{feedbackStatus}</p>}
      </form>
    </section>
  );
}
