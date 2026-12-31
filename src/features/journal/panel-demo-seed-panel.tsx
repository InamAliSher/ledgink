// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL } from "../../i18n/catalog";






export function DemoSeedPanel({ hasEntries, onSeed, locale = "en-AU" }: {
  hasEntries: boolean; onSeed: () => void; locale?: string;
}) {
  const ur = locale === "ur-PK";
  const L = makeL(locale);
  return (
    <section aria-label={L("Demo data")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Demo data")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("One click adds demo contacts, items, bank lines, an invoice, a bill and five posted entries.")}
        {hasEntries ? L(" Your books already have entries, so seeding is disabled to protect them. Add a new company first for a clean demo.") : ""}
      </p>
      <button disabled={hasEntries}
        className="mt-2 rounded-md bg-accent px-3 py-1 text-sm font-medium text-on-accent"
        onClick={onSeed}>{L("Load demo data")}</button>
    </section>
  );
}

