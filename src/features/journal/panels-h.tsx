// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { type CurrencyCode } from "../../core/money";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";

import { type Document } from "../../core/documents";

import { peppolReadiness, peppolScore } from "../../core/peppol";
import { saftXml } from "../../core/saft";
import { parseReceiptText } from "../../core/receipt";
import { suggestCategory } from "../../core/categorise";


export function PeppolPanel({ documents }: { documents: Document[] }) {
  const [supplier, setSupplier] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [buyerId, setBuyerId] = useState("");
  const doc = documents.find((d) => d.kind === "invoice");
  const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
  const checks = doc ? peppolReadiness(doc, supplier, supplierId, buyerId) : [];
  return (
    <section aria-label="Peppol readiness" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Peppol readiness check")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">Supplier <input aria-label="Peppol supplier name" placeholder="Supplier name" value={supplier}
          onChange={(e) => setSupplier(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Supplier ID <input aria-label="Supplier Peppol ID" placeholder="Supplier ID scheme:value" value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)} className={inputCls} /></label>
        <label className="text-sm">Buyer ID <input aria-label="Buyer Peppol ID" placeholder="Buyer ID scheme:value" value={buyerId}
          onChange={(e) => setBuyerId(e.target.value)} className={inputCls} /></label>
      </div>
      {doc ? (
        <>
          <p className="mt-2 text-sm">Readiness for {doc.number}: <strong>{peppolScore(checks)}%</strong></p>
          <ul className="mt-1 space-y-1 text-sm">
            {checks.map((c) => (
              <li key={c.label} className="flex gap-x-2 border-t border-hairline py-1">
                <span className={c.ok ? "text-proof-ok" : "text-proof-bad"}>{c.ok ? "Ready" : "Missing"}</span>
                <span>{c.label}</span><span className="ms-auto text-ink-muted">{c.hint}</span>
              </li>
            ))}
          </ul>
        </>
      ) : <p className="mt-2 text-sm text-ink-muted">Create an invoice first.</p>}
    </section>
  );
}

export function SaftPanel({ accounts, entries, currency }: {
  accounts: { code: string; name: string; role: string }[];
  entries: PostedEntry[]; currency: CurrencyCode;
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const inPeriod = entries.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  const invalidRange = Boolean(from && to && from > to);
  const download = () => {
    const blob = new Blob([saftXml(accounts as never, entries, "My books", currency, from, to)], { type: "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "ledgink-saft.xml"; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section aria-label="SAF-T export" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("SAF-T export")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Audit file with chart and {inPeriod.length} of {entries.length} posted entries in the selected period. Country SAF-T variants differ; validate against your authority schema before filing.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">From <input type="date" aria-label="SAF-T from date" value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
        <label className="text-sm">To <input type="date" aria-label="SAF-T to date" value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
      </div>
      {invalidRange && <p className="mt-1 text-sm text-warning">From date is after To date.</p>}
      <button disabled={invalidRange} className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:cursor-not-allowed disabled:opacity-50" onClick={download}>
        Download SAF-T XML
      </button>
    </section>
  );
}

export function ReceiptPanel({ onDraft }: {
  onDraft: (vendor: string, total: string, date: string) => void;
}) {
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
        const { recognize } = await import("tesseract.js");
        const { data } = await recognize(file, "eng");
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
      setNote("Could not read that image locally. Paste OCR text instead.");
    }
  };
  return (
    <section aria-label="Receipt OCR draft" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Receipt draft (local OCR)")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Image stays on this device. Review every field; OCR guesses are never posted silently.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input type="file" accept="image/*" aria-label="Receipt image"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) void scanImage(f); }} />
      </div>
      <label className="mt-2 block text-sm">Receipt text <textarea aria-label="Receipt OCR text" placeholder={"Vendor\nDate\nTOTAL 1,180.00"} value={text}
        onChange={(e) => setText(e.target.value)} rows={4}
        className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-xs" /></label>
      {note && <p className="mt-1 text-sm text-ink-muted">{note}</p>}
      <p className="mt-1 text-sm">
        Vendor <strong>{draft.vendor || "?"}</strong> · Date <strong>{draft.date || "?"}</strong> · Total <strong>{draft.total || "?"}</strong>
      </p>
      <button className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
        disabled={!draft.vendor || !draft.total}
        onClick={() => onDraft(draft.vendor, draft.total, draft.date)}>Create bill draft</button>
      {(!draft.vendor || !draft.total) && <p className="mt-1 text-sm text-ink-muted">Vendor and total are needed before creating the draft.</p>}
    </section>
  );
}

export function CategorisePanel({ entries }: { entries: PostedEntry[] }) {
  const [description, setDescription] = useState("");
  const suggestion = suggestCategory(entries, description);
  return (
    <section aria-label="Categorise suggestions" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Categorise suggestion (no AI)")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Word matching against your own posted history. Nothing leaves this device, no model involved.</p>
      <label className="mt-2 block text-sm">Bank description <input aria-label="Bank description" placeholder="Bank line description" value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
      <p className="mt-2 text-sm">
        {description.trim()
          ? suggestion
            ? <>Suggested account <strong>{suggestion.account}</strong> ({suggestion.confidence}% confidence, matched {suggestion.matchedWords.join(", ")})</>
            : "No suggestion from history yet. Categorise once and it learns the words."
          : "Type a bank description to see the suggestion."}
      </p>
    </section>
  );
}

