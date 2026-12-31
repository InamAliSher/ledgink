// SPDX-License-Identifier: Apache-2.0
import { makeL } from "../../i18n/catalog";

import { EmptyState } from "../../ui/EmptyState";
import { PageHeader } from "../../ui/PageHeader";
import { Toolbar } from "../../ui/Toolbar";
import { cashMovement } from "../../core/cash-chart";
import { workQueue } from "../../core/work-queue";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatDate } from "../../core/dates";
import { type PostedEntry } from "../../core/ledger";


import { type Account } from "../../core/accounts";
import { docBalance, type Document } from "../../core/documents";
import type { CountryPack } from "../../core/tax";
import { type BankLine } from "../../core/bank";
import { accountBalances as balancesOf } from "../../core/ledger";
import { profitLoss as plOf } from "../../core/reports";

export function WorkQueue({ entries, documents, bankLines, pack, currency, locale, chart, today }: {
  entries: PostedEntry[]; documents: Document[]; bankLines: BankLine[];
  pack: CountryPack; currency: CurrencyCode; locale: string; chart: Account[]; today: string;
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const ur = locale === "ur-PK";
  const L = makeL(locale);
  const queueLabel = (label: string) => !ur ? label : label
    .replace(/^Chase overdue invoice /, "زائد المیعاد انوائس کا پیچھا کریں ")
    .replace(/^Pay bill /, "بل ادا کریں ")
    .replace(/^Review draft invoice /, "مسودہ انوائس دیکھیں ")
    .replace(/^Review draft bill /, "مسودہ بل دیکھیں ")
    .replace(/^Review draft quote /, "مسودہ کوٹ دیکھیں ")
    .replace(/^Review draft order /, "مسودہ آرڈر دیکھیں ")
    .replace(/^Review bank line · /, "بینک لائن دیکھیں · ")
    .replace(/^Tax payable balance to review$/, "قابلِ ادائیگی ٹیکس بیلنس دیکھیں");
  const overdue = documents.filter((d) => d.kind === "invoice" && d.status !== "draft"
    && docBalance(d, pack) > 0n && d.dueDate < today);
  const cash = balancesOf(entries).get("1010 Bank — Main") ?? 0n;
  const profit = plOf(entries, chart).netProfit;
  const empty = entries.length === 0 && documents.length === 0;
  const queue = workQueue(entries, documents, bankLines, pack, today)
    .map((item) => ({ label: item.label, value: money(item.amountMinor), section: item.section }));
  if (empty) {
    return (
      <section aria-label={L("Work queue", "کام کی قطار")} className="mt-4 rounded-xl border border-hairline bg-paper-raised px-6 py-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">{L("Ledger desk", "لیجر ڈیسک")}</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">{L("Your books, in permanent ink.", "آپ کے کھاتے، مستقل سیاہی میں۔")}</h2>
        <p className="mt-2 max-w-xl text-sm text-ink-muted">
          {L("Start with demo data in Settings, post a journal entry, or create your first invoice. Everything stays in this browser.", "ترتیبات میں ڈیمو ڈیٹا سے شروع کریں، جرنل اندراج پوسٹ کریں، یا پہلی انوائس بنائیں۔ سب کچھ اسی براؤزر میں رہتا ہے۔")}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <button className="rounded-md bg-accent px-3 py-1.5 font-medium text-on-accent"
            onClick={() => { window.location.hash = "settings"; }}>{L("1 · Load demo data", "1 · ڈیمو ڈیٹا لوڈ کریں")}</button>
          <button className="rounded-md border border-hairline px-3 py-1.5"
            onClick={() => { window.location.hash = "invoices"; }}>{L("2 · Create an invoice", "2 · انوائس بنائیں")}</button>
          <button className="rounded-md border border-hairline px-3 py-1.5"
            onClick={() => { window.location.hash = "journal"; }}>{L("3 · Post with proof", "3 · ثبوت کے ساتھ پوسٹ کریں")}</button>
        </div>
      </section>
    );
  }
  return (
    <section aria-label={L("Work queue", "کام کی قطار")} className="mt-4">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-hairline bg-hairline md:grid-cols-4">
        {([[`${L("Cash at bank", "بینک میں نقدی")} (${currency})`, money(cash)], [`${L("Net profit", "خالص نفع")} (${currency})`, money(profit)],
          [L("Overdue invoices", "زائد المیعاد انوائس"), overdue.length ? String(overdue.length) : L("None", "کوئی نہیں")],
          [L("Posted entries", "پوسٹ شدہ اندراجات"), String(entries.length)]] as [string, string][]).map(([label, value]) => (
          <div key={label} className="bg-paper-raised px-4 py-3">
            <p className="text-xs text-ink-muted">{label}</p>
            <p className="money mt-1 text-xl font-semibold tracking-tight">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold">{L("Cash movement", "نقدی کی حرکت")}</h2>
          <p className="text-xs text-ink-muted">{L("Bank account, signed, latest first in activity below", "بینک کھاتہ، دستخط شدہ، تازہ ترین پہلے نیچے سرگرمی میں")}</p>
        </div>
        {cashMovement(entries).length === 0
          ? <p className="mt-2 text-sm text-ink-muted">{L("No bank movement posted yet.", "ابھی کوئی بینک حرکت پوسٹ نہیں ہوئی۔")}</p>
          : <div className="relative mt-3 flex h-28 items-stretch gap-2 before:absolute before:inset-x-0 before:top-1/2 before:border-t before:border-hairline" role="img" aria-label={L("Cash movement chart, signed amounts, zero line at base", "نقدی حرکت چارٹ، دستخط شدہ رقوم، بنیاد پر صفر لائن")}>
              {cashMovement(entries).map((move) => (
                <div key={move.seq} className="flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1">
                  <div title={`#${move.seq} ${formatDate(move.date, locale)} ${money(move.amountMinor)}`}
                    className="mx-auto w-full max-w-16 rounded-t"
                    style={{ height: `${move.heightPercent * 0.36}%`, minHeight: "8px", transform: move.amountMinor >= 0n ? "translateY(-50%)" : "translateY(50%)",
                      background: move.amountMinor >= 0n ? "var(--brass)" : "var(--proof-bad)" }} />
                  <span className="text-[10px] text-ink-muted">#{move.seq} · {formatDate(move.date, locale)}</span>
                  <span className="money text-[10px] text-ink-muted">{money(move.amountMinor)}</span>
                </div>
              ))}
            </div>}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <Toolbar label={L("Work queue", "کام کی قطار")}><PageHeader title={L("Ready for review · overdue first", "جائزے کے لیے تیار · زائد المیعاد پہلے")} /></Toolbar>
        {queue.length === 0
          ? <EmptyState>{L("Nothing waiting. Books are clear.", "کچھ منتظر نہیں۔ کھاتے صاف ہیں۔")}</EmptyState>
          : <ul className="mt-1 divide-y divide-hairline text-sm">
              {queue.map((q, i) => (
                <li key={i} className="flex items-center gap-3 py-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-[var(--brass)]" aria-hidden />
                  <a className="underline-offset-2 hover:underline" href={`#/${q.section}`}>{queueLabel(q.label)}</a>
                  <span className="money ms-auto font-medium">{q.value}</span>
                </li>
              ))}
            </ul>}
      </div>
      <div className="mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3">
        <PageHeader title={L("Recent activity", "حالیہ سرگرمی")} />
        <table className="mt-1 w-full text-sm">
          <thead><tr className="text-start text-xs text-ink-muted"><th scope="col" className="py-1 pe-3 font-medium">{L("Entry", "اندراج")}</th><th scope="col" className="py-1 pe-3 font-medium">{L("Date", "تاریخ")}</th><th scope="col" className="py-1 pe-3 font-medium">{L("Description", "تفصیل")}</th><th scope="col" className="py-1 text-end font-medium">{L("Amount", "رقم")}</th></tr></thead>
          <tbody className="divide-y divide-hairline">
          {entries.slice(-5).reverse().map((e) => (
            <tr key={e.seq}>
              <td className="py-2 pe-3 text-ink-muted">#{e.seq}</td>
              <td className="whitespace-nowrap py-2 pe-3">{formatDate(e.date, locale)}</td>
              <td className="max-w-0 truncate py-2 pe-3" title={e.lines[0]?.description || e.lines[0]?.account}>{e.lines[0]?.description || e.lines[0]?.account}</td>
              <td className="money py-2 text-end">{money(e.lines.reduce((n, l) => n + (l.amountMinor > 0n ? l.amountMinor : 0n), 0n))}</td>
            </tr>
          ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

