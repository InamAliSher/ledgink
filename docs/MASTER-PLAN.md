# Ledgink master plan

Principle: one screen, one job. Every screen must load seeded, show
non-zero meaningful data in demo, never crash, never stack unrelated
country worksheets. Money is signed bigint minor units. Posted entries
are append-only, hash-chained, idempotent. Corrections are reversals.

## Screens, in order
1. Dashboard: cash, receivables, payables, overdue, work queue, forecast.
2. Journal: keyboard grid, proof bar, post, reverse, attachments, lock.
3. Invoices: list, detail preview, create, post, pay, credit note, print.
4. Quotes and orders: convert to invoice, sales order fulfilment.
5. Contacts: customers, suppliers, statements, balances.
6. Bills: create, post, pay, expense claims, mileage, receipt draft.
7. Bank: import CSV/CAMT/MT940/OFX, triage, rules, match, reconcile.
8. Inventory: items, price list, barcode, stock count, COGS.
9. Payroll: employees, payslips, leave, super, timesheets.
10. Assets and loans: register, depreciation, acquisition, loan schedule.
11. Reports: trial balance, P&L, balance sheet, aged, cashflow, pack.
12. Tax and e-invoice: only selected country pack worksheet, UBL, Peppol readiness.
13. Settings and tools: company, chart, backup/restore, sync, roles, audit export.

## Data model
JournalLine, PostedEntry (seq, hash, prevHash, idempotencyKey, frozen),
Document, Contact, BankLine, InventoryItem, FixedAsset, Budget, Account.
Tax is versioned country-pack data, never core branches.

## Workflows
Quote -> invoice -> post -> payment -> statement.
Bill -> post -> payment. Bank line -> match or create entry.
Period close: reconcile bank, review aged, tax worksheet, lock date.

## Phases
Phase 1: every screen loads seeded without crash (smoke test in CI).
Phase 2: demo seed non-zero on dashboard, tax, reports, bank.
Phase 3: remove ts-nocheck, typed ctx.
Phase 4: IndexedDB canonical, cross-tab lock.
Phase 5: real-phone and native Urdu gates.

## Four layers
1. Ledger core: money, journal, posting, hash chain, tax packs.
2. Workflows: sales, purchases, banking, payroll, inventory, assets.
3. Insight: reports, tax worksheets, cashflow, audit export.
4. Platform: storage, sync, server auth, PWA, i18n.

Navigation is a work queue by default: dashboard first, overdue first,
unmatched bank first. Unfinished capability is hidden, never a dead panel.

## Milestones
Ledger -> reports -> sales/purchases -> banking -> period close.
Each milestone acceptance: seeded screen loads, non-zero demo values,
unit + keyboard + screens smoke green, CI green, live deployment.

## Capability matrix
Dashboard ready, Journal ready, Invoices ready, Orders ready,
Contacts ready, Bills ready, Bank ready, Inventory ready, Payroll starter,
Assets ready, Reports ready, Tax starter (selected pack only),
Settings ready. Payroll/tax are starter data, not filing advice.

## Six surfaces
Home, Banking, Sales, Purchases, Books, Settings. Current 13 nav items
map into these six; no surface ships as a dead panel.
Build order: split monolith and remove ts-nocheck, demo seed default,
IndexedDB canonical, auto snapshot, DB invariants, work queue, bank rec v1.

## P0 order
Module locks, cash coding in bank triage, tie-out reports (trial balance
equals balance sheet equals P&L retained), mobile contracts (360px, 48px
targets, no overflow), backup zip dry-run restore before any release.

## Release gates A-E
A ledger proof, B reports tie-out, C sales/purchases cycle,
D banking reconciliation, E period close and backup restore.
MVP boundary: gates A-D plus selected-pack tax starter. No filing,
no Peppol sending, no payroll filing claims inside MVP.

## Screen detail
Each screen: header with company/date/currency, work queue first,
primary table, detail drawer, empty state with next action, announce
region for results. Acceptance per screen is the screens smoke test
plus seeded non-zero values where the screen reports money.
P0 foundation and ledger, P1 workflows and banking, P2 insight,
mobile, Urdu, release gates.

Commit messages describe the improvement, never batch numbers.

## Gemini road plan, 28 Dec 2026
Verified at source: main daf80bf, 26 batch files (462 lines, helpers used only by their tests except importerPreview in property tests), JournalScreen + ScreenPanels + panels-a..h = 4,303 lines, tax components all post to 2100 Tax payable.
Board decision: keep hash routing and React state for now (no router/state library until split proves need); structured IndexedDB stores over SQLite-WASM (smaller bundle, no OPFS worker risk, $0); no Evolu/CRDT on money. Implement phases 1-4 one leg at a time, verify each claim before fixing, no report-only legs.
Phase 1: delete/move batch helpers, dead exports/deps, docs dedupe, split screens, strict TS.
Phase 2: structured storage, attachment blobs, server validation/revocation/hash verify, sync cursor, restore errors, loginFails spoof fix.
Phase 3: immutable accountId, atomic subledger-GL, multicurrency base/FX, input/output tax + WHT, invariants.
Phase 4: OCR/importers/UBL validation/PWA/fonts/categorise real or flagged.
