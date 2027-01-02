// SPDX-License-Identifier: Apache-2.0

import {fill, localiseMessage, panelTitle, makeL } from "../../i18n/catalog";

import { useEffect, useState } from "react";


import { MAX_RECEIPT_TEXT_CHARS, parseReceiptText } from "../../core/receipt";
import { readReceiptImage, RECEIPT_TEXT_KEY, RECEIPT_TOO_LARGE } from "../../core/receipt-ocr";
import { formatDate } from "../../core/dates";



export function ReceiptPanel({ onDraft, locale = "en-AU" }: {
  onDraft: (vendor: string, total: string, date: string) => void; locale?: string;
}) {
  const L = makeL(locale);
  const [text, setText] = useState(() => {
    try { return (sessionStorage.getItem(RECEIPT_TEXT_KEY) ?? "").slice(0, MAX_RECEIPT_TEXT_CHARS); } catch { return ""; }
  });
  const [note, setNote] = useState("");
  useEffect(() => {
    try { sessionStorage.removeItem(RECEIPT_TEXT_KEY); } catch { /* private mode */ }
  }, []);
  const draft = parseReceiptText(text);
  const scanImage = async (file: File) => {
    try {
      setNote("Reading locally with on-device OCR…");
      const read = await readReceiptImage(file);
      setText(read);
      setNote(read.trim() ? "Text read locally. Check vendor, date and total before drafting." : "No text found in image.");
    } catch (err) {
      setNote(err instanceof Error && err.message === RECEIPT_TOO_LARGE
        ? RECEIPT_TOO_LARGE
        : "Could not read that image locally. Paste OCR text instead.");
    }
  };
  return (
    <section aria-label={L("Receipt OCR draft")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Receipt draft (local OCR)")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("Image stays on this device. Review every field; OCR guesses are never posted silently.")}</p>
      <p className="mt-1 text-sm text-ink-muted">{L("On-device OCR reads English text only. For other languages, paste the receipt text instead; the parser still understands total and vendor labels in every interface language.")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input type="file" accept="image/*" capture="environment" aria-label={L("Receipt image")}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void scanImage(f); }} />
      </div>
      <label className="mt-2 block text-sm">{L("Receipt text")} <textarea maxLength={MAX_RECEIPT_TEXT_CHARS} aria-label={L("Receipt OCR text")} placeholder={L("Example only:\nVendor name\nDate\nTOTAL 1,180.00")} value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX_RECEIPT_TEXT_CHARS))} rows={4}
        className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      {note && <p className="mt-1 text-sm text-ink-muted">{localiseMessage(locale, note)}</p>}
      <p className="mt-1 text-sm">
        {fill(L("Vendor {vendor} · Date {date} · Total {total}"), { vendor: draft.vendor || "?", date: draft.date ? formatDate(draft.date, locale) : "?", total: draft.total || "?" })}
      </p>
      <button className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
        disabled={!draft.vendor || !draft.total}
        onClick={() => onDraft(draft.vendor, draft.total, draft.date)}>{L("Create bill draft")}</button>
      {(!draft.vendor || !draft.total) && <p className="mt-1 text-sm text-ink-muted">{L("Vendor and total are needed before creating the draft.")}</p>}
    </section>
  );
}

