// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";
import {
  aiProposeOnly, cashflowScenarios, CHART_TEMPLATES, mergeCommands,
  migrationPreview, payPagePayload, timingProxy, type MigrationSource,
} from "../../core/closable";

export function ClosablePanel() {
  const [template, setTemplate] = useState("soleTrader");
  const [source, setSource] = useState<MigrationSource>("xero");
  const [csv, setCsv] = useState("Date,Description,Amount\n2026-01-01,Sale,100");
  const preview = migrationPreview(source, csv);
  const scenarios = cashflowScenarios(100000n, 10000n);
  const proposal = aiProposeOnly("monthly rent");
  const merged = mergeCommands(
    [{ id: "a", device: "phone", clock: 2, kind: "post", payload: "" }],
    [{ id: "b", device: "laptop", clock: 1, kind: "post", payload: "" }]);
  return (
    <section aria-label="Setup and tools" className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">Setup wizard and tools</h2>
      <div className="mt-2 text-sm"><strong>Sync: encrypted file first, relay optional.</strong> Passphrase never leaves this device. <strong>Help centre.</strong> Tour: Dashboard, Journal
      Alt+B balance, Invoices create, Bank triage, Reports drill. Empty states tell
      the next job. Changelog: batches 1-12, Archival Precision, demo live.</div>
      <ol className="mt-2 list-decimal ps-5 text-sm">
        <li>Choose chart template: {Object.keys(CHART_TEMPLATES).join(", ")}</li>
        <li>Preview migration mapping before import</li>
        <li>Capture receipts by camera or share target</li>
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.keys(CHART_TEMPLATES).map((name) => (
          <button key={name} className="rounded-md border border-hairline px-2 py-1 text-sm"
            onClick={() => setTemplate(name)}>{name}</button>
        ))}
      </div>
      <p className="mt-2 text-sm">{template}: {CHART_TEMPLATES[template]!.map((a) => `${a.code} ${a.name}`).join(" · ")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(["xero", "qbo", "zoho", "wave"] as MigrationSource[]).map((name) => (
          <button key={name} className="rounded-md border border-hairline px-2 py-1 text-sm"
            onClick={() => setSource(name)}>{name}</button>
        ))}
      </div>
      <textarea aria-label="Migration CSV" value={csv} onChange={(e) => setCsv(e.target.value)}
        className="mt-2 w-full rounded-md border border-hairline px-2 py-1 text-sm" rows={3} />
      <p className="text-sm">Preview: {preview.rows} rows, mapped {preview.mapped.join(", ") || "none"},
        ready {preview.ready ? "yes" : "no"}. Nothing imports without confirmation.</p>
      <p className="mt-2 text-sm">Pay page QR text: {payPagePayload("INV-0001", 100000n, "https://pay.example").qrText}</p>
      <p className="text-sm">13-week cashflow: {scenarios.map((s) => `${s.name} ${s.endingMinor}`).join(" · ")}</p>
      <p className="text-sm">BYO-AI propose only: {proposal.account} ({proposal.reason}).
        Local key stays in this browser, never stored on a server, nothing posts.</p>
      <p className="text-sm">Sync simulation merged order: {merged.map((c) => c.id).join(", ")}</p>
      <p className="text-sm">Timing proxy: {timingProxy(20, 50).estimatedSeconds}s. {timingProxy(20, 50).note}.</p>
      <label className="mt-2 block text-sm">Capture inbox camera
        <input type="file" accept="image/*" capture="environment" className="ms-2" />
      </label>
    <form className="mt-3" onSubmit={(e) => e.preventDefault()}>
        <label className="text-sm">Feedback (local only)
          <input name="feedback" className="ms-2 rounded-md border border-hairline px-2 py-1" />
        </label>
        <button className="ms-2 rounded-md border border-hairline px-2 py-1 text-sm">Save feedback</button>
      </form>
    </section>
  );
}
