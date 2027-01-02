// SPDX-License-Identifier: Apache-2.0

import { capList } from "../../core/list-cap";
import { ListCapNote } from "../../ui/ListCapNote";
import {panelTitle, makeL, fill } from "../../i18n/catalog";
import { formatMoney, type CurrencyCode } from "../../core/money";
import { formatNumber } from "../../core/dates";

import { useState } from "react";


import { type InventoryItem } from "../../core/inventory";

import { searchSku } from "../../core/sku-search";


export function BarcodeSearchPanel({ items, currency, locale, onInvoice }: {
  items: InventoryItem[]; currency: CurrencyCode; locale: string;
  onInvoice: (item: InventoryItem) => void;
}) {
  const L = makeL(locale);
  const [query, setQuery] = useState("");
  const [scanNote, setScanNote] = useState("");
  const money = (n: bigint) => formatMoney(n, currency, locale);
  const results = searchSku(items, query);
  const scan = async () => {
    const Detector = (window as unknown as { BarcodeDetector?: new () => {
      detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>;
    } }).BarcodeDetector;
    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setScanNote(L("Camera barcode scanning is not supported in this browser. Type or paste the barcode, most scanners type it like a keyboard."));
      return;
    }
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();
      const detector = new Detector();
      const codes = await detector.detect(video);
      if (codes[0]) setQuery(codes[0].rawValue.slice(0, 200));
      else setScanNote(L("No barcode seen. Try again closer, or type it."));
      video.srcObject = null;
    } catch {
      setScanNote(L("Camera unavailable or permission denied. Type or paste the barcode."));
    } finally {
      // The camera must turn off even when play/detect throws.
      stream?.getTracks().forEach((t) => t.stop());
    }
  };
  return (
    <section aria-label={L("Barcode SKU search")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Barcode / SKU search")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <label className="text-sm">{L("Barcode / SKU")} <input maxLength={200} type="search" autoComplete="off" aria-label={L("Barcode or SKU")} placeholder={L("Scan or type barcode / SKU")} value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="rounded-md border border-hairline bg-paper-raised px-2 py-1 font-mono text-sm" /></label>
        <button className="rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => void scan()}>
          {L("Scan with camera")}
        </button>
      </div>
      {scanNote && <p className="mt-1 text-sm text-ink-muted">{scanNote}</p>}
      <ul className="mt-2 space-y-1 text-sm">
        {capList(results).visible.map((item) => (
          <li key={item.id} className="flex flex-wrap gap-x-3 border-t border-hairline py-1">
            <span className="font-mono">{item.sku}</span><span>{item.name}</span>
            <span className="text-ink-muted">{formatNumber(item.quantity, locale)}{item.unit ? ` ${item.unit}` : ""} {L("on hand")}</span>
            {item.salePriceMinor && <span className="money">{money(item.salePriceMinor)}</span>}
            <button aria-label={fill(L("Invoice one {sku} {name}"), { sku: item.sku, name: item.name })} className="ms-auto text-xs underline" disabled={!item.salePriceMinor} title={item.salePriceMinor ? undefined : L("Set a sale price first")}
              onClick={() => onInvoice(item)}>{L("Invoice one")}</button>
          </li>
        ))}
        {results.length === 0 && <li className="text-ink-muted">{query.trim() ? L("No item matches that barcode or SKU.") : L("Type a barcode or SKU to search.")}</li>}
      </ul>
      <ListCapNote capped={capList(results)} locale={locale} />
    </section>
  );
}

