// SPDX-License-Identifier: Apache-2.0

import {localiseMessage, panelTitle, makeL } from "../../i18n/catalog";

import { useState } from "react";


import { parseReceiptText } from "../../core/receipt";
import { formatDate } from "../../core/dates";



export function ReceiptPanel({ onDraft, locale = "en-AU" }: {
  onDraft: (vendor: string, total: string, date: string) => void; locale?: string;
}) {
  const L = makeL(locale);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const draft = parseReceiptText(text);
  const scanImage = async (file: File) => {
    const Detector = (window as unknown as { TextDetector?: new () => {
      detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>;
    } }).TextDetector;
    if (!Detector) {
      try {
        setNote("Reading locally with on-device OCR…");
        const { createWorker, PSM } = await import("tesseract.js");
        const worker = await createWorker("eng", undefined, { workerPath: "/ocr/worker.min.js", corePath: "/ocr", langPath: "/ocr", workerBlobURL: false, gzip: true });
        await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
        const { data } = await worker.recognize(file);
        await worker.terminate();
        setText(data.text);
        setNote(data.text.trim() ? "Text read locally. Check vendor, date and total before drafting." : "No text found in image.");
      } catch {
        setNote("Could not read that image locally. Paste OCR text instead.");
      }
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const found = await new Detector().detect(bitmap);
      setText(found.map((f) => f.rawValue).join("\n"));
      setNote(found.length ? "Text read locally. Check vendor, date and total before drafting." : "No text found in image.");
    } catch {
      setNote(L("Could not read that image locally. Paste OCR text instead."));
    }
  };
  return (
    <section aria-label={L("Receipt OCR draft")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Receipt draft (local OCR)")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{L("Image stays on this device. Review every field; OCR guesses are never posted silently.")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input type="file" accept="image/*" aria-label={L("Receipt image")}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void scanImage(f); }} />
      </div>
      <label className="mt-2 block text-sm">{L("Receipt text")} <textarea aria-label={L("Receipt OCR text")} placeholder={L("Example only:\nVendor name\nDate\nTOTAL 1,180.00")} value={text}
        onChange={(e) => setText(e.target.value)} rows={4}
        className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      {note && <p className="mt-1 text-sm text-ink-muted">{localiseMessage(locale, note)}</p>}
      <p className="mt-1 text-sm">
        {L("Vendor")} <strong>{draft.vendor || "?"}</strong> · {L("Date")} <strong>{draft.date ? formatDate(draft.date, locale) : "?"}</strong> · {L("Total")} <strong>{draft.total || "?"}</strong>
      </p>
      <button className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
        disabled={!draft.vendor || !draft.total}
        onClick={() => onDraft(draft.vendor, draft.total, draft.date)}>{L("Create bill draft")}</button>
      {(!draft.vendor || !draft.total) && <p className="mt-1 text-sm text-ink-muted">{L("Vendor and total are needed before creating the draft.")}</p>}
    </section>
  );
}

