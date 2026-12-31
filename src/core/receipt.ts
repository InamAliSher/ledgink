// SPDX-License-Identifier: Apache-2.0
export interface ReceiptDraft { vendor: string; date: string; total: string }
const validDate = (y: number, m: number, d: number) => {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};
export function parseReceiptText(text: string): ReceiptDraft {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const labelled = lines.find((l) => /^(supplier|vendor|from|sold by)\s*:/i.test(l));
  const vendor = labelled
    ? labelled.replace(/^[^:]+:\s*/, "").trim()
    : lines.find((l) => !/^(tax invoice|invoice|receipt|cash memo)$/i.test(l)) ?? "";
  const dateMatch = text.match(/(\d{4})-(\d{2})-(\d{2})|(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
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
    if (/subtotal|sub-total/i.test(line)) continue;
    if (/grand t[0o]tal|amount due|balance due|t[0o]tal/i.test(line)) {
      const m = line.match(/([\d,]+\.\d{2}|\d{1,3}(?:\.\d{3})+\.\d{2}|\d[\d,]*)(?:\s*\/-)?\s*$/)
        ?? line.match(/([\d,]+\.\d{2})/);
      if (m) {
        const raw = m[1]!;
        total = /^\d{1,3}(\.\d{3})+\.\d{2}$/.test(raw)
          ? raw.replace(/\.(?=\d{3}\.)/g, "")
          : raw.includes(".") ? raw.replace(/,/g, "") : `${raw.replace(/,/g, "")}.00`;
      }
    }
  }
  if (!total) {
    const amounts = [...text.matchAll(/([\d,]+\.\d{2})/g)]
      .map((m) => Number(m[1]!.replace(/,/g, "")));
    if (amounts.length) total = Math.max(...amounts).toFixed(2);
  }
  return { vendor, date, total };
}
