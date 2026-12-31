// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";






export function DemoSeedPanel({ hasEntries, onSeed, locale = "en-AU" }: {
  hasEntries: boolean; onSeed: () => void; locale?: string;
}) {
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  return (
    <section aria-label={L("Demo data", "ڈیمو ڈیٹا")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Demo data")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("One click adds demo contacts, items, bank lines, an invoice, a bill and five posted entries.", "ایک کلک سے ڈیمو رابطے، آئٹمز، بینک لائنز، ایک انوائس، ایک بل اور پانچ پوسٹ شدہ اندراجات شامل ہوتے ہیں۔")}
        {hasEntries ? L(" Your books already have entries, so seeding is disabled to protect them. Add a new company first for a clean demo.", " آپ کے کھاتوں میں پہلے سے اندراجات ہیں، اس لیے حفاظت کے لیے سیڈنگ بند ہے۔ صاف ڈیمو کے لیے پہلے نئی کمپنی شامل کریں۔") : ""}
      </p>
      <button disabled={hasEntries}
        className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent disabled:opacity-50"
        onClick={onSeed}>{L("Load demo data", "ڈیمو ڈیٹا لوڈ کریں")}</button>
    </section>
  );
}

