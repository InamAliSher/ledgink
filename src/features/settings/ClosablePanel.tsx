// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";
import {
  aiProposeOnly, cashflowScenarios, CHART_TEMPLATES,
  migrationPreview, type MigrationSource,
} from "../../core/closable";

export function ClosablePanel({ locale = "en-AU" }: { locale?: string }) {
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const templateLabel = (name: string) => !ur ? (name === "soleTrader" ? "Sole trader" : name) : ({ soleTrader: "واحد تاجر", retail: "خوردہ", services: "خدمات" } as Record<string, string>)[name] ?? name;
  const scenarioLabel = (name: string) => !ur ? name : ({ base: "بنیادی", upside: "بہتر", downside: "کمتر" } as Record<string, string>)[name] ?? name;
  const [template, setTemplate] = useState("soleTrader");
  const [source, setSource] = useState<MigrationSource>("xero");
  const [csv, setCsv] = useState("Date,Description,Amount\n2026-01-01,Sale,100");
  const [feedback, setFeedback] = useState("");
  const [feedbackStatus, setFeedbackStatus] = useState("");
  const preview = migrationPreview(source, csv);
  const scenarios = cashflowScenarios(100000n, 10000n);
  const proposal = aiProposeOnly("monthly rent");
  return (
    <section aria-label={L("Setup and tools", "سیٹ اپ اور ٹولز")} className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{L("Setup wizard and tools", "سیٹ اپ وزرڈ اور ٹولز")}</h2>
      <div className="mt-2 text-sm">{ur ? <><strong>سنک: پہلے خفیہ فائل، ریلے اختیاری۔</strong> پاس فریز اس ڈیوائس سے باہر نہیں جاتا۔ <strong>مدد مرکز۔</strong> دورہ: ڈیش بورڈ، جرنل Alt+B بیلنس، انوائس بنائیں، بینک جانچ، رپورٹس تفصیل۔ خالی حالتیں اگلا کام بتاتی ہیں۔ حالیہ کام: سیڈ شدہ ڈیمو، خفیہ سنک فائل، مکمل کام کی قطار۔</> : <><strong>Sync: encrypted file first, relay optional.</strong> Passphrase never leaves this device. <strong>Help centre.</strong> Tour: Dashboard, Journal Alt+B balance, Invoices create, Bank triage, Reports drill. Empty states tell the next job. Recent work: seeded demo, encrypted sync file, complete work queue.</>}</div>
      <ol className="mt-2 list-decimal ps-5 text-sm">
        <li>{L("Choose chart template:", "چارٹ ٹیمپلیٹ منتخب کریں:")} {Object.keys(CHART_TEMPLATES).map(templateLabel).join(", ")}</li>
        <li>{L("Preview migration mapping before import", "درآمد سے پہلے منتقلی میپنگ دیکھیں")}</li>
        <li>{L("Capture receipts by camera or share target", "کیمرے یا شیئر ٹارگٹ سے رسیدیں لیں")}</li>
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.keys(CHART_TEMPLATES).map((name) => (
          <button key={name} className="rounded-md border border-hairline px-2 py-1 text-sm"
            onClick={() => setTemplate(name)}>{templateLabel(name)}</button>
        ))}
      </div>
      <p className="mt-2 text-sm">{templateLabel(template)}: {CHART_TEMPLATES[template]!.map((a) => `${a.code} ${a.name}`).join(" · ")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {(["xero", "qbo", "zoho", "wave", "myob", "sage", "tally"] as MigrationSource[]).map((name) => (
          <button key={name} className="rounded-md border border-hairline px-2 py-1 text-sm"
            onClick={() => setSource(name)}>{{ xero: "Xero", qbo: "QuickBooks Online", zoho: "Zoho", wave: "Wave", myob: "MYOB", sage: "Sage", tally: "Tally" }[name]}</button>
        ))}
      </div>
      <label className="mt-2 block text-sm">{L("Migration CSV (example shown, replace with yours)", "منتقلی CSV (مثال دکھائی گئی ہے، اپنی لگائیں)")}
      <textarea aria-label={L("Migration CSV", "منتقلی CSV")} value={csv} onChange={(e) => setCsv(e.target.value)}
        className="mt-1 w-full rounded-md border border-hairline px-2 py-1 text-sm" rows={3} /></label>
      <p className="text-sm">{ur ? `پیش منظر: ${preview.rows} قطاریں، میپ شدہ ${preview.mapped.join(", ") || "کوئی نہیں"}، تیار ${preview.ready ? "ہاں" : "نہیں"}۔ تصدیق کے بغیر کچھ درآمد نہیں ہوتا۔` : `Preview: ${preview.rows} rows, mapped ${preview.mapped.join(", ") || "none"}, ready ${preview.ready ? "yes" : "no"}. Nothing imports without confirmation.`}</p>
      
      <p className="text-sm">{L("13-week cashflow example:", "13 ہفتے نقد بہاؤ مثال:")} {scenarios.map((s) => `${scenarioLabel(s.name)} ${(Number(s.endingMinor) / 100).toLocaleString()}`).join(" · ")}</p>
      <p className="text-sm">{ur ? `BYO-AI صرف تجویز: ${proposal.account}۔ مقامی کلید اسی براؤزر میں رہتی ہے، سرور پر کبھی محفوظ نہیں، کچھ پوسٹ نہیں ہوتا۔` : `BYO-AI propose only: ${proposal.account} (${proposal.reason}). Local key stays in this browser, never stored on a server, nothing posts.`}</p>
      <p className="text-sm">{L("Sync merge order is deterministic and conflicts stay visible; money never uses last-write-wins.", "سنک مرج ترتیب متعین ہے اور تنازعات نظر آتے ہیں؛ پیسہ کبھی آخری تحریر نہیں جیتتا۔")}</p>
      
      <label className="mt-2 block text-sm">{L("Capture inbox camera", "ان باکس کیمرہ کیپچر")}
        <input type="file" accept="image/*" capture="environment" className="ms-2" />
      </label>
    <form className="mt-3" onSubmit={(e) => {
        e.preventDefault();
        if (!feedback.trim()) return;
        try {
          const prior = JSON.parse(localStorage.getItem("ledgink.feedback") ?? "[]") as string[];
          localStorage.setItem("ledgink.feedback", JSON.stringify([...prior, feedback.trim()]));
          setFeedbackStatus(L("Feedback saved in this browser.", "رائے اس براؤزر میں محفوظ ہو گئی۔"));
          setFeedback("");
        } catch { setFeedbackStatus(L("Feedback could not be saved in this browser.", "رائے اس براؤزر میں محفوظ نہیں ہو سکی۔")); }
      }}>
        <label className="text-sm">{L("Feedback (local only)", "رائے (صرف مقامی)")}
          <input name="feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)}
            className="ms-2 rounded-md border border-hairline px-2 py-1" />
        </label>
        <button disabled={!feedback.trim()} className="ms-2 rounded-md border border-hairline px-2 py-1 text-sm disabled:opacity-50">{L("Save feedback", "رائے محفوظ کریں")}</button>
        {feedbackStatus && <p role="status" className="mt-1 text-sm">{feedbackStatus}</p>}
      </form>
    </section>
  );
}
