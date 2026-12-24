// SPDX-License-Identifier: Apache-2.0
export interface ReceiptDraft { vendor: string; date: string; total: string }
export function parseReceiptText(text: string): ReceiptDraft {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const vendor = lines[0] ?? "";
  const dateMatch = text.match(/(\d{4}-\d{2}-\d{2})|(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  let date = "";
  if (dateMatch?.[1]) date = dateMatch[1];
  else if (dateMatch) {
    date = `${dateMatch[4]}-${(dateMatch[3] ?? "1").padStart(2, "0")}-${(dateMatch[2] ?? "1").padStart(2, "0")}`;
  }
  let total = "";
  for (const line of lines) {
    if (/total|amount due|balance/i.test(line)) {
      const m = line.match(/([\d,]+\.\d{2})/);
      if (m) total = m[1]!.replace(/,/g, "");
    }
  }
  if (!total) {
    const amounts = [...text.matchAll(/([\d,]+\.\d{2})/g)]
      .map((m) => Number(m[1]!.replace(/,/g, "")));
    if (amounts.length) total = Math.max(...amounts).toFixed(2);
  }
  return { vendor, date, total };
}
