// SPDX-License-Identifier: Apache-2.0
import { makeL } from "../../i18n/catalog";

import { formatMoney, type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";



import { taxBoxes } from "../../core/tax-worksheet";



export function TaxWorksheetPanel({ entries, currency, locale, title, codes, labels, note }: {
  entries: PostedEntry[]; currency: CurrencyCode; locale: string;
  title: string; codes: string[]; note: string;
  labels: { sales: string; purchases: string; output: string; input: string; net: string };
}) {
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const ur = locale === "ur-PK";
  const L = makeL(locale);
  const T: Record<string, string> = {
    "BAS worksheet (AU)": "BAS ورک شیٹ (AU)", "VAT return boxes (UK)": "VAT ریٹرن خانے (UK)",
    "GST return summary (NZ)": "GST ریٹرن خلاصہ (NZ)", "FBR sales tax summary (PK)": "FBR سیلز ٹیکس خلاصہ (PK)",
    "Starter worksheet from GST-coded posted lines. G1 is net sales here, add GST for the inclusive label. Not lodgement advice.":
      "GST کوڈ شدہ پوسٹ لائنوں سے ابتدائی ورک شیٹ۔ یہاں G1 خالص فروخت ہے، شامل لیبل کے لیے GST جوڑیں۔ جمع کرانے کا مشورہ نہیں۔",
    "Starter boxes from VAT-coded posted lines. Box 6 and 7 are net values here. Not filing advice.":
      "VAT کوڈ شدہ پوسٹ لائنوں سے ابتدائی خانے۔ یہاں خانہ 6 اور 7 خالص قدریں ہیں۔ فائلنگ کا مشورہ نہیں۔",
    "Starter summary from GST15-coded posted lines, NZ pack added. Not filing advice.":
      "GST15 کوڈ شدہ پوسٹ لائنوں سے ابتدائی خلاصہ، NZ پیک شامل۔ فائلنگ کا مشورہ نہیں۔",
    "Starter summary from sales-tax-coded posted lines for the FBR monthly return working papers. Annexure detail and filing stay with you or your tax adviser.":
      "FBR ماہانہ ریٹرن کے ورکنگ پیپرز کے لیے سیلز ٹیکس کوڈ شدہ پوسٹ لائنوں سے ابتدائی خلاصہ۔ ضمیمہ تفصیل اور فائلنگ آپ یا آپ کے ٹیکس مشیر کے پاس رہتی ہے۔",
    "G1 Total sales (net)": "G1 کل فروخت (خالص)", "G11 Non-capital purchases (net)": "G11 غیر سرمایہ خریداری (خالص)",
    "1A GST on sales": "1A فروخت پر GST", "1B GST on purchases": "1B خریداری پر GST",
    "Net GST payable / (refund)": "خالص GST قابلِ ادائیگی / (واپسی)",
    "Box 6 Total sales (net)": "خانہ 6 کل فروخت (خالص)", "Box 7 Total purchases (net)": "خانہ 7 کل خریداری (خالص)",
    "Box 1 VAT due on sales": "خانہ 1 فروخت پر VAT واجب", "Box 4 VAT reclaimed": "خانہ 4 VAT واپس لیا گیا",
    "Box 5 Net VAT payable / (reclaim)": "خانہ 5 خالص VAT قابلِ ادائیگی / (دعویٰ)",
    "Total sales (net)": "کل فروخت (خالص)", "Total purchases (net)": "کل خریداری (خالص)",
    "GST collected": "GST جمع شدہ", "GST credits": "GST کریڈٹ",
    "Taxable sales (net)": "قابلِ ٹیکس فروخت (خالص)", "Taxable purchases (net)": "قابلِ ٹیکس خریداری (خالص)",
    "Output sales tax": "آؤٹ پٹ سیلز ٹیکس", "Input sales tax": "ان پٹ سیلز ٹیکس",
    "Net sales tax payable / (adjustable)": "خالص سیلز ٹیکس قابلِ ادائیگی / (ایڈجسٹ ایبل)",
  };
  const tr = (text: string) => ur ? (T[text] ?? text) : text;
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const invalidRange = Boolean(from && to && from > to);
  const inPeriod = entries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const b = taxBoxes(entries, codes, from, to);
  const rows: [string, bigint][] = [
    [labels.sales, b.salesNetMinor], [labels.purchases, b.purchasesNetMinor],
    [labels.output, b.outputTaxMinor], [labels.input, b.inputTaxMinor],
    [labels.net, b.netTaxMinor],
  ];
  return (
    <section aria-label={tr(title)} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{tr(title)}</h2>
      <p className="mt-1 text-sm text-ink-muted">{tr(note)}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        <label>{L("From", "سے")} <input type="date" aria-label={`${tr(title)} ${L("from date", "شروع تاریخ")}`} value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        <label>{L("To", "تک")} <input type="date" aria-label={`${tr(title)} ${L("to date", "اختتام تاریخ")}`} value={to} onChange={(e) => setTo(e.target.value)} className="rounded-md border border-hairline bg-paper-raised px-2 py-1" /></label>
        {(from || to) && <button className="underline" onClick={() => { setFrom(""); setTo(""); }}>{L("All dates", "تمام تاریخیں")}</button>}
        <span className="self-center text-ink-muted">{inPeriod.length} {L("posted entries in period", "مدت میں پوسٹ شدہ اندراجات")}</span>
      </div>
      {invalidRange && <p className="mt-1 text-sm text-warning">{L("From date is after To date, so no entries match.", "شروع تاریخ اختتام تاریخ کے بعد ہے، اس لیے کوئی اندراج نہیں ملتا۔")}</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map(([label, value]) => (
          <li key={label} className="flex border-t border-hairline py-1">
            <span>{tr(label)}</span><span className="money ms-auto">{money(value)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

