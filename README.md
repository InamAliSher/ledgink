![Ledgink](brand/b-proofline-l/lockup.svg)

# Ledgink

Double-entry books in permanent ink.

Local-first, open-source accounting for small books (global claim is a goal, not proven). Keyboard-first journal entry,
exact money, append-only posting with a hash chain, tax as data, RTL-ready (Urdu in native review)
and dark mode from day one. Browser books live locally by default and export as one JSON backup.
Optional self-host server (Hono + SQLite, scrypt auth, 30-day sessions,
encrypted sync relay) is in [server/index.mjs](server/index.mjs). Encrypted
file sync (AES-GCM, PBKDF2) is in [src/core/sync.ts](src/core/sync.ts).
Prototype boundaries: tax/payroll are starter data, not filing advice;
Urdu deeper strings await native review; trademark not cleared.

## Try it

Live demo: https://ledgink-app-demo.pages.dev/ (synthetic data only,
noindex, no analytics; books stay in your browser).

```sh
npm install
npm run dev
```

Open the journal, click a cell, and type. Press `?` for shortcuts.

- Arrows / Tab move, type to edit, Enter commits down, Esc cancels
- `Alt+B` fill balancing amount, `Alt+D` duplicate, `Alt+C` create account
- `Alt+T` add tax lines from the country pack (AU, PK, GB, IN, NZ)
- Paste rows from a spreadsheet; preview shows errors before anything applies
- Post entry: Draft → Queued (local outbox) → Posted. Posted entries never
  edit; corrections are reversals, and every hash links to the one before

Money expressions like `120*1.1` parse exactly over signed bigint minor
units. Excess precision is flagged, never rounded. Urdu and Arabic-Indic
digits are understood.

## Verify

```sh
npm test            # unit + property tests
npm run check       # import guards (core stays React-free)
npm run build
npm run check:bundle  # JS gzip budget 350KB
npm run test:keyboard # browser keyboard contract (needs Chrome)
npm run test:a11y     # axe-core, WCAG 2 A/AA
```

## What is in

Journal grid with proof bar, period lock, attachments, hash chain and
reversals. Invoices, bills, quotes, purchase and sales orders, credit
notes, recurring invoices, statements, reminders, payment-link copy,
UBL e-invoice export and a Peppol readiness check. Contacts, chart
import, bank import with rules and AI-free categorise suggestions,
Xero/QBO journal import, local receipt OCR draft. Inventory with price
list, barcode search and stock counts. Payroll import, payslips, leave,
super calculator, expense claims and mileage. Budgets, projects, roles,
multi-company books, multi-currency with FX revaluation, fixed assets,
loans, timesheets. Reports: trial balance, profit and loss, balance
sheet, aged receivables and payables, cashflow forecast, tax summary,
BAS (AU), VAT boxes (UK), GST summary (NZ), FBR summary (PK), SAF-T
export, audit CSV, report pack print. Cmd/Ctrl+K command palette.
103 unit tests, keyboard contract and axe checks in CI.

## Honest limits

Single device: books live in local storage and IndexedDB, export/import
is the backup; there is no server sync yet. Tax worksheets are starter
summaries from coded lines, not filing advice or lodgement. Roles are
local only. Urdu is in native review; panel headings are translated,
deeper strings still English. Trademark and domain are not cleared. Demo is live on Cloudflare Pages with a synthetic-data banner.

Phase notes live in [docs/PHASE0.md](docs/PHASE0.md) to
[docs/PHASE5.md](docs/PHASE5.md); which research changed what is in
[docs/RESOURCE-USE.md](docs/RESOURCE-USE.md). Latest deep audit:
[docs/AUDIT-2026-12-24.md](docs/AUDIT-2026-12-24.md). Commits are signed; see
[docs/SIGNING.md](docs/SIGNING.md). Name and trademark notes:
[TRADEMARK.md](TRADEMARK.md) and [TRADEMARKS.md](TRADEMARKS.md).

## Licence

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). The Ledgink
name and branding are not licensed; see [TRADEMARKS.md](TRADEMARKS.md).
Contributions use the Developer Certificate of Origin
([DCO.md](DCO.md)): sign off commits with `git commit -s`.
Third-party packages keep their own licences; see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Docker

`docker compose up --build`, then open http://localhost:8080. The image
serves the static app only; your books stay in your browser.

Accessibility: see [ACCESSIBILITY.md](ACCESSIBILITY.md).
