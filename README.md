![Ledgink](brand/b-proofline-l/lockup.svg)

# Ledgink

Double-entry books in permanent ink.

[![CI](https://github.com/InamAliSher/ledgink/actions/workflows/ci.yml/badge.svg)](https://github.com/InamAliSher/ledgink/actions/workflows/ci.yml)
[![CodeQL](https://github.com/InamAliSher/ledgink/actions/workflows/codeql.yml/badge.svg)](https://github.com/InamAliSher/ledgink/actions/workflows/codeql.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Live demo](https://img.shields.io/badge/demo-live-brightgreen.svg)](https://ledgink-app-demo.pages.dev/)

![Ledgink dashboard, light theme](docs/assets/dashboard-light.png)

<details>
<summary>Dark theme</summary>

![Ledgink dashboard, dark theme](docs/assets/dashboard-dark.png)

</details>

Local-first, open-source accounting for small books. Global by design: country tax packs ship for Australia, Pakistan, New Zealand, the United Kingdom, India, the UAE, Saudi Arabia, Malaysia, Indonesia, Germany, France, Spain, Canada, the United States and Brazil, and interface languages include English, Urdu, Arabic, Hindi, Indonesian, Malay, Spanish, French, German and Portuguese, chosen in Company settings. New countries and languages are data packs, added without core changes; interface dictionaries for Urdu, Arabic, Hindi, Indonesian, Malay, Spanish, French, German and Portuguese cover the shell, navigation, demo banner, command palette and panel strings routed through the catalog (1,456 strings each for the eight on-demand dictionaries, loaded when that language is selected, in review and not yet native-reviewed). No source file chooses display text by an Urdu-or-English or RTL-or-English ternary, and a guard test enforces that; action-handler status announcements, core error messages, generated client statements, document email drafts, invoice reminder drafts, payment requests and the crash recovery screen resolve through the same catalog, with locale language, direction, dates and money formatting. Keyboard-first journal entry,
exact money, append-only posting with a hash chain, tax as data, RTL-ready (Urdu in native review)
and dark mode from day one. Browser books live locally by default and export as one JSON backup.
Optional self-host server (Hono + SQLite, scrypt auth, 30-day sessions,
encrypted sync relay) is in [server/index.mjs](server/index.mjs). Encrypted
file sync (AES-GCM, PBKDF2) is in [src/core/sync.ts](src/core/sync.ts).
Prototype boundaries: tax/payroll are starter data, not filing advice;
Urdu deeper strings await native review; trademark not cleared.

How the pages are organised, and why jurisdiction lives in Company
settings: [docs/STRUCTURE.md](docs/STRUCTURE.md).

## Try it

Technical preview. The live demo at https://ledgink-app-demo.pages.dev/ is a demo only:
synthetic data, noindex, no analytics, and it resets. For real books, run your own
copy locally (`npm ci && npm run dev`, then build and serve `dist/`) or self-host
the optional server. Your books stay on your device unless you export them or push
an encrypted copy to a relay you choose.

```sh
npm ci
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
npm run test:screens  # seeded values, 14 screens, mobile overflow
npm run test:design   # light and dark screenshots
npm run check:notices # third-party notices match the lockfile
```

## What is in

Journal grid with proof bar, period lock, attachments, hash chain and
reversals. Invoices, bills, quotes, purchase and sales orders, credit
notes, recurring invoices, statements, reminders, payment-link copy,
UBL e-invoice export and a Peppol readiness check. Contacts, chart
import, bank import with rules and AI-free categorise suggestions,
Xero/QBO journal import, local receipt OCR draft (English text; paste text for other languages). Inventory with price
list, barcode search and stock counts. Payroll import, payslips, leave,
super calculator, expense claims and mileage. Budgets, projects, roles,
multi-company books, multi-currency with FX revaluation, fixed assets,
loans, timesheets. Reports: trial balance, profit and loss, balance
sheet, aged receivables and payables, cashflow forecast, tax summary,
BAS (AU), VAT boxes (UK), GST summary (NZ), FBR summary (PK), SAF-T
export, audit CSV, report pack print. Cmd/Ctrl+K command palette.
486 unit tests, keyboard contract, seeded screens, light/dark design
shots and axe checks. Dashboard work queue covers overdue invoices,
bills, drafts, unmatched bank lines and tax payable; cash chart shows
signed bank movement. Backup export dry-runs, import verifies the hash
chain, hourly snapshot restore is in the journal More menu, and
encrypted books export/import and relay push and pull are in Settings. Bank reconciliation report (statement vs book, cleared/uncleared, difference explained) with cash balances, per-module period locks, per-command merge review, period close checklist, report period/as-at dates, asset salvage value and acquisition date, inventory unit/category and low-stock list, contact email/phone/type and search, and loan lender totals are in the app.

## Honest limits

Browser books live in local storage and IndexedDB by default, sync
across tabs on the same device, and export/import as backup or
encrypted sync file. The self-host server relay stores ciphertext only,
owner-scoped, and the browser can push and pull encrypted books. Tax worksheets are starter
summaries from coded lines, not filing advice or lodgement. Roles are
local only. Urdu is in native review; journal, banking, documents, home,
reports, settings and deeper panel labels, placeholders and
aria-labels are translated through the message catalog, with a
test guarding that every catalogued string has an Urdu entry. Trademark and domain are not cleared. Demo is live on Cloudflare Pages with a synthetic-data banner.

Design and engineering notes: [docs/ROADMAP.md](docs/ROADMAP.md),
[docs/SYNC-DESIGN.md](docs/SYNC-DESIGN.md),
[docs/URDU-GLOSSARY.md](docs/URDU-GLOSSARY.md) and
[docs/USER-TESTING.md](docs/USER-TESTING.md). Commits are signed; see
[docs/SIGNING.md](docs/SIGNING.md). Name and trademark notes:
[TRADEMARKS.md](TRADEMARKS.md). Contributing:
[CONTRIBUTING.md](CONTRIBUTING.md). Security reports:
[SECURITY.md](SECURITY.md). Changes: [CHANGELOG.md](CHANGELOG.md).

## Licence

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). The Ledgink
name and branding are not licensed; see [TRADEMARKS.md](TRADEMARKS.md).
Contributions use the Developer Certificate of Origin
([DCO.md](DCO.md)): sign off commits with `git commit -s`.
Third-party packages keep their own licences; see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Docker

`docker compose up --build`, then open <http://localhost:8080>. The
image runs the self-host server: it serves the app and stores books,
documents and encrypted sync envelopes in SQLite on the `/data`
volume, owner-scoped behind sign-in. Browser-only use without the
server keeps books in your browser instead.

Accessibility: see [ACCESSIBILITY.md](ACCESSIBILITY.md).
