// SPDX-License-Identifier: Apache-2.0
import { canonicalDecimal, normaliseDecimalDigits } from "./decimal";
import { foldText } from "./text-fold";
import { truncateText } from "./share-feedback";

export interface ReceiptDraft { vendor: string; date: string; total: string }
/** OCR/pasted receipt text is parsed on every keystroke in the
 *  panel, so the parser itself caps its input and vendor output. */
export const MAX_RECEIPT_TEXT_CHARS = 100_000;
export const MAX_RECEIPT_VENDOR_CHARS = 200;
const validDate = (y: number, m: number, d: number) => {
  // Date.UTC with a year below 100 maps years 0-99 onto 1900-1999.
  const date = new Date(Date.UTC(2000, m - 1, d));
  date.setUTCFullYear(y);
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};
// Label words in every interface language (English, Urdu, Arabic,
// Hindi, Indonesian, Malay, Spanish, French, German, Portuguese),
// compared folded so accents, harakat and keyboard variants match.
const VENDOR_LABELS = [
  "supplier", "vendor", "from", "sold by",
  "فراہم کنندہ", "فروخت کنندہ", "دکان",
  "المورد", "البائع", "المتجر",
  "आपूर्तिकर्ता", "विक्रेता", "दुकान",
  "pemasok", "penjual", "toko", "pembekal", "kedai",
  "proveedor", "vendedor", "tienda",
  "fournisseur", "vendeur", "magasin",
  "lieferant", "verkäufer", "geschäft",
  "fornecedor", "loja",
];
const HEADINGS = [
  "tax invoice", "invoice", "receipt", "cash memo",
  "ٹیکس انوائس", "انوائس", "رسید",
  "فاتورة ضريبية", "فاتورة", "إيصال",
  "कर चालान", "चालान", "रसीद",
  "faktur pajak", "faktur", "kuitansi", "invois cukai", "invois", "resit",
  "factura", "recibo", "facture", "reçu",
  "rechnung", "quittung", "fatura",
];
const SUBTOTAL_LABELS = [
  "subtotal", "sub-total", "ذیلی مجموعہ", "المجموع الفرعي",
  "उप-कुल", "subjumlah", "sous-total", "zwischensumme",
];
const TOTAL_LABELS = [
  "grand total", "amount due", "balance due", "total", "t0tal",
  "کل رقم", "مجموعہ", "واجب الادا رقم",
  "المبلغ الإجمالي", "الإجمالي", "المبلغ المستحق",
  "कुल राशि", "कुल", "देय राशि",
  "total keseluruhan", "jumlah keseluruhan", "jumlah bayar", "jumlah",
  "importe total", "total a pagar", "montant total", "total à payer",
  "gesamtbetrag", "gesamt", "zu zahlen",
  "valor total",
];
const foldedSet = (labels: string[]) => new Set(labels.map(foldText));
const VENDOR_FOLDED = foldedSet(VENDOR_LABELS);
const HEADING_FOLDED = foldedSet(HEADINGS);
const SUBTOTAL_FOLDED = [...foldedSet(SUBTOTAL_LABELS)];
const TOTAL_FOLDED = TOTAL_LABELS.map(foldText).filter(Boolean);

/** Last readable amount on a line, canonical two-decimal text. */
function amountFrom(line: string): string {
  const tokens = [...line.matchAll(/-?\d[\d\s.,'’]*\d|-?\d/g)].map((m) => m[0].trim());
  for (const token of tokens.reverse()) {
    // A lone 4-digit token beside others is a year or code, not a total.
    if (/^-?\d{4}$/.test(token) && tokens.length > 1) continue;
    const cleaned = token.replace(/\s/g, "");
    const canonical = canonicalDecimal(/^\d{1,3}(\.\d{3})+\.\d{2}$/.test(cleaned) ? cleaned.replace(/\.(?=\d{3}\.)/g, "") : cleaned);
    if (canonical === null) continue;
    const negative = canonical.startsWith("-");
    const [whole = "0", fraction = ""] = canonical.replace("-", "").split(".");
    if (fraction.length > 2) continue;
    return `${negative && (whole !== "0" || /[1-9]/.test(fraction)) ? "-" : ""}${whole}.${fraction.padEnd(2, "0")}`;
  }
  return "";
}

export function parseReceiptText(text: string): ReceiptDraft {
  // Digits first: Urdu/Arabic-Indic/Devanagari digits and the Arabic
  // decimal separator read the same as Latin ones everywhere below.
  const normalised = normaliseDecimalDigits(truncateText(text, MAX_RECEIPT_TEXT_CHARS)).replace(/٫/g, ".").replace(/٬/g, ",");
  const lines = normalised.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const labelled = lines.find((l) => {
    const m = /^([^:：]{1,40})[:：]\s*(.+)$/.exec(l);
    return m !== null && VENDOR_FOLDED.has(foldText(m[1]!));
  });
  const vendor = labelled
    ? labelled.replace(/^[^:：]+[:：]\s*/, "").trim()
    : lines.find((l) => !HEADING_FOLDED.has(foldText(l))) ?? "";
  // Every date candidate is considered: an impossible or expiry/due
  // date early in the text must not hide the receipt date after it,
  // and a date-labelled line wins over an unlabelled one.
  let date = "";
  let labelledDate = "";
  for (const line of lines) {
    const folded = foldText(line);
    if (/expiry|expires|valid until|due date|card/.test(folded)) continue;
    for (const m of line.matchAll(/(\d{4})-(\d{2})-(\d{2})|(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/g)) {
      const [y, mo, d] = m[1]
        ? [Number(m[1]), Number(m[2]), Number(m[3])]
        : [Number(m[6]), Number(m[5]), Number(m[4])];
      if (!validDate(y, mo, d)) continue;
      const iso = `${String(y).padStart(4, "0")}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      if (!date) date = iso;
      if (!labelledDate && /date|تاریخ|تاريخ|तारीख|tanggal|tarikh|fecha|datum|data/.test(folded)) labelledDate = iso;
    }
  }
  date = labelledDate || date;
  // Strongest label wins, not the last line: "Total tax", "Total
  // items", cash/change and discount lines after the grand total must
  // not replace it. Within one strength the last readable line wins.
  let total = "";
  let totalStrength = -1;
  for (const line of lines) {
    const folded = foldText(line);
    if (SUBTOTAL_FOLDED.some((label) => folded.includes(label))) continue;
    if (/total (tax|vat|gst|items?|qty|quantity|discount|paid|cash|change|savings?)\b/.test(folded)) continue;
    const label = TOTAL_FOLDED.find((l) => folded.includes(l));
    if (!label) continue;
    const amount = amountFrom(line.replace(/\/-\s*$/, ""));
    if (!amount) continue;
    const strength = /grand|due|payable|overall|keseluruhan|gesamt|إجمالي|اجمالي|کل/.test(label) ? 2
      : label === "total" || label === "t0tal" ? 1 : 2;
    if (strength >= totalStrength) { total = amount; totalStrength = strength; }
  }
  if (!total) {
    // Largest decimal amount anywhere, compared exactly in minor units.
    let best: bigint | null = null;
    for (const m of normalised.matchAll(/\d[\d.,]*[.,]\d{2}(?!\d)/g)) {
      const canonical = canonicalDecimal(m[0]);
      if (canonical === null) continue;
      const [whole = "0", fraction = ""] = canonical.split(".");
      const minor = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
      if (best === null || minor > best) best = minor;
    }
    if (best !== null) total = `${best / 100n}.${String(best % 100n).padStart(2, "0")}`;
  }
  return { vendor: truncateText(vendor, MAX_RECEIPT_VENDOR_CHARS), date, total };
}
