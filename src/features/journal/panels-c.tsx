// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";
import { AriaSelect } from "../../ui/AriaSelect";

import { bookValue, monthlyDepreciation, type FixedAsset } from "../../core/assets";
import { budgetRows, type Budget } from "../../core/budgets";
import { projectTotals } from "../../core/projects";
import { roleLabel, type Role } from "../../core/roles";
import { activityCsv, auditCsv } from "../../core/audit-export";
import { parsePayrollCsv, payrollSummary, payrollTerms } from "../../core/payroll";


export function PayrollPanel({ currency, locale, country, onImport }: { currency: CurrencyCode; locale: string; country: string; onImport: (text: string, period: string) => void }) {
  const [text, setText] = useState("");
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const preview = parsePayrollCsv(text, currency);
  const summary = payrollSummary(preview.rows);
  const terms = payrollTerms(country);
  const money = (n: bigint) => formatMoney(n, currency, locale);
  return (
    <section aria-label="Payroll import" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Payroll journal import")}</h2>
      <p className="mt-1 text-xs text-ink-muted">
        CSV: employee, gross, {terms.tax}, {terms.contribution}, net. Gross must equal tax + net; the contribution is on top.
      </p>
      <div className="mt-2 flex flex-wrap items-start gap-2">
        <label className="w-full max-w-xl text-sm">Payroll CSV <textarea aria-label="Payroll CSV" rows={3} value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Employee,Gross,Tax,${terms.contribution},Net\nAyesha,200000,30000,22000,170000`}
          className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
        <label className="text-sm">Pay period
          <input type="month" aria-label="Pay period" value={period} onChange={(e) => setPeriod(e.target.value)}
            className="ms-2 rounded-md border border-hairline bg-paper-raised px-2 py-1" />
        </label>
        <button className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          disabled={!preview.rows.length || !period}
          onClick={() => { onImport(text, period); setText(""); }}>Post payroll journal</button>
      </div>
      {text.trim() && (
        <p className="mt-2 text-sm" role="status">
          Preview {period}: {summary.employees} employees · gross {money(summary.grossMinor)} ·
          {terms.tax} {money(summary.taxMinor)} · {terms.contribution} {money(summary.superMinor)} · net {money(summary.netMinor)}
          {preview.errors.length ? ` · ${preview.errors.join("; ")}` : ""}
        </p>
      )}
    </section>
  );
}

export function AssetsPanel({ assets, currency, locale, onAdd, onDepreciate }: {
  assets: FixedAsset[]; currency: CurrencyCode; locale: string;
  onAdd: (name: string, cost: string, lifeYears: string, salvage: string, acquiredOn: string) => void;
  onDepreciate: (asset: FixedAsset) => void;
}) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [life, setLife] = useState("");
  const [salvage, setSalvage] = useState("");
  const [acquiredOn, setAcquiredOn] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  return (
    <section aria-label="Fixed assets" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Fixed assets")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Name <input aria-label="Asset name" placeholder="Name" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Cost <input inputMode="decimal" autoComplete="off" aria-label="Asset cost" placeholder="Cost" value={cost}
          onChange={(e) => setCost(e.target.value)} className={`${inputCls} w-32`} /></label>
        <label className="text-sm">Life <input inputMode="decimal" autoComplete="off" aria-label="Asset life years" placeholder="Life (years)" value={life}
          onChange={(e) => setLife(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">Salvage <input inputMode="decimal" autoComplete="off" aria-label="Asset salvage value" placeholder="Salvage (optional)" value={salvage}
          onChange={(e) => setSalvage(e.target.value)} className={`${inputCls} w-36`} /></label>
        <label className="text-sm">Acquired <input type="date" aria-label="Asset acquired date" value={acquiredOn}
          onChange={(e) => setAcquiredOn(e.target.value)} className={inputCls} /></label>
        <button disabled={!name.trim() || !cost.trim() || !life.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onAdd(name, cost, life, salvage, acquiredOn); setName(""); setCost(""); setLife(""); setSalvage(""); setAcquiredOn(""); }}>
          Add asset
        </button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {assets.map((asset) => (
          <li key={asset.id} className="flex flex-wrap items-center gap-x-3 border-t border-hairline py-1">
            <span>{asset.name}</span>
            <span className="text-ink-muted">
              cost{" "}{money(asset.costMinor)} · {asset.lifeYears}y straight-line · {asset.monthsDepreciated} months{asset.salvageMinor ? ` · salvage ${money(asset.salvageMinor)}` : ""}{asset.acquiredOn ? ` · acquired ${asset.acquiredOn}` : ""}
            </span>
            <span>book value{" "}<span className="money">{money(bookValue(asset))}</span></span>
            <span className="text-ink-muted">{money(monthlyDepreciation(asset))}/month</span>
            <button aria-label={`Post depreciation ${asset.name}`} className="ms-auto text-xs underline" onClick={() => onDepreciate(asset)}>
              Post depreciation
            </button>
          </li>
        ))}
        {assets.length === 0 && <li className="text-ink-muted">No fixed assets yet.</li>}
      </ul>
    </section>
  );
}

export function BudgetsPanel({ budgets, entries, chart, currency, locale, onAdd, onRemove }: {
  budgets: Budget[]; entries: PostedEntry[]; chart: { code: string; name: string }[];
  currency: CurrencyCode; locale: string;
  onAdd: (account: string, month: string, amount: string) => void;
  onRemove: (id: string) => void;
}) {
  const [account, setAccount] = useState("");
  const [month, setMonth] = useState("");
  const [amount, setAmount] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const rows = budgetRows(budgets, entries);
  return (
    <section aria-label="Budgets" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Budgets")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <AriaSelect label="Budget account" value={account || "none"}
          onChange={(value) => setAccount(value === "none" ? "" : value)}
          options={[{ value: "none", label: "Account" },
            ...chart.map((a) => ({ value: `${a.code} ${a.name}`, label: `${a.code} ${a.name}` }))]} />
        <label className="text-sm">Month <input aria-label="Budget month" placeholder="2026-12" value={month}
          onChange={(e) => setMonth(e.target.value)} className={`${inputCls} w-28`} /></label>
        <label className="text-sm">Amount <input inputMode="decimal" autoComplete="off" aria-label="Budget amount" placeholder="Amount" value={amount}
          onChange={(e) => setAmount(e.target.value)} className={`${inputCls} w-32`} /></label>
        <button disabled={!account || !month.trim() || !amount.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onAdd(account, month, amount); setAmount(""); }}>Add budget</button>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{r.account} · {r.month}</span>
            <span className="text-ink-muted">budget{" "}<span className="money">{money(r.amountMinor)}</span></span>
            <span>actual{" "}<span className="money">{money(r.actualMinor)}</span></span>
            <span className={r.varianceMinor < 0n ? "text-proof-bad" : "text-proof-ok"}>
              variance{" "}<span className="money">{money(r.varianceMinor)}</span></span>
            <button aria-label={`Remove budget ${r.account} ${r.month}`} className="ms-auto text-xs underline" onClick={() => onRemove(r.id)}>Remove</button>
          </li>
        ))}
        {rows.length === 0 && <li className="text-ink-muted">No budgets yet.</li>}
      </ul>
    </section>
  );
}

export function ProjectsPanel({ projects, entries, currency, locale, onAdd, onTagDraft }: {
  projects: string[]; entries: PostedEntry[]; currency: CurrencyCode; locale: string;
  onAdd: (name: string) => void; onTagDraft: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const totals = projectTotals(entries);
  return (
    <section aria-label="Projects" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Projects")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Project <input aria-label="Project name" placeholder="Project name" value={name}
          onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
        <button title={!name.trim() ? "Enter a name first" : undefined} disabled={!name.trim()}
          className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => { onAdd(name); setName(""); }}>Add project</button>
        {projects.map((pr) => (
          <button key={pr} className="rounded-md border border-hairline px-3 py-1 text-sm"
            onClick={() => onTagDraft(pr)}>Tag draft: {pr}</button>
        ))}
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {totals.map((t) => (
          <li key={t.project} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span>{t.project}</span>
            <span className="text-ink-muted">income{" "}<span className="money">{money(t.incomeMinor)}</span></span>
            <span className="text-ink-muted">expense{" "}<span className="money">{money(t.expenseMinor)}</span></span>
            <span>net{" "}<span className="money">{money(t.netMinor)}</span></span>
          </li>
        ))}
        {totals.length === 0 && <li className="text-ink-muted">No tagged entries yet. Tag a draft, then post it.</li>}
      </ul>
    </section>
  );
}

export function RolesPanel({ role, onChange }: { role: Role; onChange: (role: Role) => void }) {
  return (
    <section aria-label="Local role" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Local role")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        One device, one role at a time. Viewer can read everything and post nothing.
      </p>
      <AriaSelect label="Role" value={role}
        onChange={(value) => onChange(value as Role)}
        options={(["owner", "bookkeeper", "viewer"] as Role[]).map((r) => ({ value: r, label: roleLabel(r) }))} />
    </section>
  );
}

export function AuditExportPanel({ entries, activity }: {
  entries: PostedEntry[]; activity: { at: string; text: string }[];
}) {
  const download = (name: string, text: string) => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };
  const today = new Date().toISOString().slice(0, 10);
  return (
    <section aria-label="Audit export" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Audit export")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Every posted line with its hash chain, plus the activity log. For your accountant or auditor.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button disabled={entries.length === 0} className="rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
          onClick={() => download(`ledgink-audit-${today}.csv`, auditCsv(entries))}>
          Download audit CSV ({entries.length} entries)
        </button>
        <button disabled={activity.length === 0} className="rounded-md border border-hairline px-3 py-1 text-sm disabled:opacity-50"
          onClick={() => download(`ledgink-activity-${today}.csv`, activityCsv(activity))}>
          Download activity CSV ({activity.length} events)
        </button>
      </div>
      {entries.length === 0 && <p className="mt-1 text-sm text-ink-muted">Post an entry before downloading the audit CSV.</p>}
      {activity.length === 0 && <p className="mt-1 text-sm text-ink-muted">No activity yet to download.</p>}
    </section>
  );
}

