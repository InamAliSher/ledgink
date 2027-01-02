// SPDX-License-Identifier: Apache-2.0
import { canonicalDecimal, normaliseDecimalDigits } from "./decimal";
import { foldText } from "./text-fold";

export interface ReceiptDraft { vendor: string; date: string; total: string }
const validDate = (y: number, m: number, d: number) => {
  const date = new Date(Date.UTC(y, m - 1, d));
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
  const tokens = [...line.matchAll(/\d[\d\s.,'’]*\d|\d/g)].map((m) => m[0].trim());
  for (const token of tokens.reverse()) {
    // A lone 4-digit token beside others is a year or code, not a total.
    if (/^\d{4}$/.test(token) && tokens.length > 1) continue;
    const cleaned = token.replace(/\s/g, "");
    const canonical = canonicalDecimal(/^\d{1,3}(\.\d{3})+\.\d{2}$/.test(cleaned) ? cleaned.replace(/\.(?=\d{3}\.)/g, "") : cleaned);
    if (canonical === null || canonical.startsWith("-")) continue;
    const [whole = "0", fraction = ""] = canonical.split(".");
    if (fraction.length > 2) continue;
    return `${whole}.${fraction.padEnd(2, "0")}`;
  }
  return "";
}

export function parseReceiptText(text: string): ReceiptDraft {
  // Digits first: Urdu/Arabic-Indic/Devanagari digits and the Arabic
  // decimal separator read the same as Latin ones everywhere below.
  const normalised = normaliseDecimalDigits(text).replace(/٫/g, ".").replace(/٬/g, ",");
  const lines = normalised.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const labelled = lines.find((l) => {
    const m = /^([^:：]{1,40})[:：]\s*(.+)$/.exec(l);
    return m !== null && VENDOR_FOLDED.has(foldText(m[1]!));
  });
  const vendor = labelled
    ? labelled.replace(/^[^:：]+[:：]\s*/, "").trim()
    : lines.find((l) => !HEADING_FOLDED.has(foldText(l))) ?? "";
  const dateMatch = normalised.match(/(\d{4})-(\d{2})-(\d{2})|(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  let date = "";
  if (dateMatch?.[1]) {
    const [y, m, d] = [Number(dateMatch[1]), Number(dateMatch[2]), Number(dateMatch[3])];
    if (validDate(y, m, d)) date = dateMatch[0];
  } else if (dateMatch) {
    const [d, m, y] = [Number(dateMatch[4]), Number(dateMatch[5]), Number(dateMatch[6])];
    if (validDate(y, m, d)) {
      date = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }
  let total = "";
  for (const line of lines) {
    const folded = foldText(line);
    if (SUBTOTAL_FOLDED.some((label) => folded.includes(label))) continue;
    if (TOTAL_FOLDED.some((label) => folded.includes(label))) {
      const amount = amountFrom(line.replace(/\/-\s*$/, ""));
      if (amount) total = amount;
    }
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
  return { vendor, date, total };
}
