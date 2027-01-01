# How Ledgink is organised

One rule governs placement: jurisdiction is set once, work happens in
sections, and nothing accounting-critical is chosen per screen.

## Company settings (Settings page, first panel)

Country, base currency, tax pack, language, company name, logo,
address, phone, email and the country tax/business number (ABN in
Australia, NTN in Pakistan, NZBN, UK VAT number, GSTIN in India) live
here and apply on every page. Country, tax pack and base currency lock
after the first posting, so past tax treatment can never drift.
Interface languages: English, Urdu, Arabic, Hindi, Indonesian, Malay, Spanish, French, German, Portuguese.

## Sections

- **Home** — work queue first (what needs attention), then cash and
  profit figures, then cash movement and recent activity.
- **Journal** — entry grid with date and period lock only; currency and
  tax pack come from Company settings and are shown, not chosen, here.
- **Banking** — statement import, matching, reconciliation. Account
  names follow the interface language.
- **Sales** — invoices, quotes and orders, contacts. Each document page
  separates **Existing** documents from the **New** document form.
- **Purchases** — bills (same Existing/New separation), inventory.
- **Books** — chart of accounts, reports, tax and e-invoice, payroll,
  assets and loans, settings and tools.

## Demo versus your books

The public demo is synthetic data only and resets. Ledgink is
local-first: for real books, run your own copy locally or self-host.
Books stay on your device unless you export a backup or push an
encrypted copy to a relay you choose.
