# Flaw audit 27 Dec 2026

Open: ScreenPanels ts-nocheck untyped ctx (670 lines, many implicit any), demo seed zeros, IndexedDB canonical, sync UI incomplete, tax/payroll starter, UBL/Peppol structural, OCR heuristic, BYO-AI word-match, inventory whole-unit, roles partial, human gates phone/Urdu/trademark/timing.
Plan: flaws first, design audit dark/light, redesign, rerun audit, fix all, manual browser every option.

Board: internal Muse board decides, developer implements best, reports each step.

27 Dec checks: 13 screens pass, a11y clean dark RTL + playground.

Design audit dark: Archival ink, brass accent, contrast clean a11y.
Design audit light: paper ledger, ink text, brass rule.

## Evening update, 27 Dec 2026

Closed since the first register: ScreenPanels typed context (no
ts-nocheck), demo auto-seeds non-zero synthetic books, cross-tab sync,
encrypted books export/import, viewer posting guards, backup dry-run
and hash-chain-verified import, fractional inventory quantities, OCR
date applied to bill drafts, lint warnings 543 to 0, signed cash
movement chart, hourly snapshot restore, exact rational loan
amortisation, complete dashboard work queue, third-party notices
regenerated and checked (166 packages).

Still open: IndexedDB-canonical transactional posting, browser-to-server
relay flow, tax/payroll filing depth, UBL/Peppol/SAF-T authority
validation, OCR model depth, BYO-AI model, paste column mapping,
full viewer read-only panels, approvals/inbox in backup, manual demo
pass over every option, docs/Wiki/Projects refresh.

Human gates only: real-phone run, native Urdu review, trademark
clearance/spend, bookkeeper keyboard timing.

## Rerun audit, 27 Dec 2026 evening

173 tests, keyboard, 13 seeded screens, 13 mobile screens, a11y
clean, 8 light/dark design shots distinct, import guard clean, lint
0 warnings, links 0 problems, notices current (166), bundle
236.8KB gz of 350KB, CodeQL open alerts 0, CI/CodeQL green on
recent mains. Manual demo QA flaws fixed: empty saved books seed,
Create menu, document kind per screen, bank file picker, stale
announcements cleared, dev-jargon settings text removed.

Remaining: tax/payroll filing depth, authority validation for
UBL/Peppol/SAF-T, OCR model, BYO-AI model, Projects board refresh.
Human gates unchanged.

## Evening rerun 2

182 tests, lint back to 0 warnings after removing dead document search state.
Links 42 files / 32 links / 0 problems. Notices current (166). README check
current. CodeQL open alerts 0. CI and CodeQL success through payroll terms;
tax overview runs in progress at audit time.
Closed since rerun 1: contacts search, low-stock list, asset salvage,
report periods, bank reconciliation summary, period close checklist,
exact document preview, dashboard empty-state actions, journal plain
labels, demo reset confirmation, palette arrow keys, payroll country
terms, tax country overview.

## Manual QA rerun, 27 December evening

Live demo, every screen, seeded values tie out (bank 535,000.00,
profit 135,000.00, trial balance 1,063,000). Fixed from that pass:
blank journal (no duplicate rent prefill), screen title/landmark/scroll,
palette covers every screen, mobile nav contrast and Settings label,
Create menu Escape, invoice 30-day terms, bank grammar, cashflow
includes drafts, lock only when checklist ready, aged basis note,
retirement calculator country term, document add disabled until
contact and amount, inventory price reason, generic Peppol ID.
Checks after: lint 0 warnings, links 42/32/0, bundle 239.8KB gz of
350KB, 182 unit tests, screens and keyboard pass.


## Night QA rerun (27 Dec 2026)

Manual pass over all 13 demo sections: no blank pages or crashes. Several
reported values came from stale saved state in that browser profile and do not
match current seed code (blank journal draft, cashflow including drafts).
Verified items fixed after the pass: fuller Create menu, context on repeated
Reverse/Archive/Invoice-one buttons, Set price disabled until a price is
entered, inventory unit/category, contact email/phone/type, asset acquisition
date, bank cash balances, loan lender totals, document preview company.
Checks: 184 unit tests, lint 0, bundle 241.0KB gz of 350KB, links 42 files /
32 links / 0 problems, a11y clean, design shots 8 pass.

## Late-night QA fixes (27 Dec 2026)

After the night rerun: document visible labels and distinct titles,
mobile nav shows current section, dashboard currency on money cards,
palette command count, bank statement example label, contacts chart
import after contacts, tax worksheet before FX revaluation, journal
More menu groups, sync disabled reasons, consistent section names,
inventory item location. Checks: 184 unit tests, lint 0, links
42 files / 32 links / 0 problems, bundle 241.5KB gz of 350KB,
screens and keyboard pass, CI success.

## Later QA fixes (27 Dec 2026)

Recurring, payment link, statement and report-pack close controls,
document print company, remove-button context, workflow and feedback
empty actions, migration example label, payroll claims and mileage,
timesheet and loan button context. Checks: 184 unit tests, lint 0,
links 42 files / 32 links / 0 problems, bundle 241.9KB gz of 350KB,
screens and keyboard pass, CI and CodeQL success.

Receipt draft, contribution post, barcode search, receiving and loan
payment controls now carry context or disabled reasons. Checks: 184
unit tests, lint 0, bundle within budget, screens and keyboard pass.

Accessible-name spacing fixed for document add and due date, cashflow
in/out/net/running, and contribution amount. Checks: 184 unit tests,
screens and keyboard pass, CI and CodeQL success.

Budgets and projects now show visible field labels and spaced totals.
Checks: 184 unit tests, lint 0, screens and keyboard pass, CI and
CodeQL success.

Audit and activity downloads disable when empty. Checks: 184 unit
tests, screens and keyboard pass, CI and CodeQL success.

Assets, contacts and chart now show visible field labels. Checks: 184
unit tests, screens and keyboard pass, CI and CodeQL success.

Loans now show visible field labels. Checks: 184 unit tests, screens
and keyboard pass, CI and CodeQL success.

Bank rules and FX revaluation now show visible field labels. Checks:
184 unit tests, screens and keyboard pass, CI and CodeQL success.

Companies now show a visible field label; reminder drafts carry invoice
context. Checks: 184 unit tests, screens and keyboard pass, CI and
CodeQL success.

Timesheet now shows visible field labels. Checks: 184 unit tests,
screens and keyboard pass, CI and CodeQL success.

Recurring invoices now show visible field labels. Checks: 184 unit
tests, screens and keyboard pass, CI and CodeQL success.

Payment link now shows a visible field label. Checks: 184 unit tests,
screens and keyboard pass, CI and CodeQL success.

Statement preview and print buttons now carry contact context. Checks:
184 unit tests, screens and keyboard pass, CI and CodeQL success.

Chart import now shows a visible label, labelled example and empty
disabled state. Checks: 184 unit tests, screens and keyboard pass, CI
and CodeQL success.

Expense claims now show visible field labels. Checks: 184 unit tests,
screens and keyboard pass, CI and CodeQL success.

Mileage now shows visible field labels. Checks: 184 unit tests, screens
and keyboard pass, CI and CodeQL success.

Price list now shows a visible sale-price label and amount spacing.
Checks: 184 unit tests, screens and keyboard pass, CI and CodeQL
success, live asset matches dist.

Barcode search now shows a visible field label. Checks: 184 unit
tests, screens and keyboard pass, CI and CodeQL success.

Payslips now show visible field labels. Checks: 184 unit tests, screens
and keyboard pass, CI and CodeQL success.

Leave balances now show visible field labels. Checks: 184 unit tests,
screens and keyboard pass, CI and CodeQL success, live asset matches
dist after a fresh deployment.

Contribution calculator now shows visible field labels. Checks: 184
unit tests, screens and keyboard pass, CI and CodeQL success, live
asset matches dist.

UBL export now shows visible field labels. Checks: 184 unit tests,
screens and keyboard pass, CI and CodeQL success, live asset matches
dist.

Peppol, receipt, and bank-description fields now show visible labels.
Checks: 184 unit tests, screens and keyboard pass, CI and CodeQL
success, live asset matches dist.

Workflow and relay fields now show visible labels. Checks: 184 unit
tests, screens and keyboard pass, CI and CodeQL success, live asset
matches dist.

Document payment fields show visible labels and row actions carry the
document number. Checks: 184 unit tests, screens and keyboard pass,
CI and CodeQL success, live asset matches dist.

Contact, opening-balance, and stock fields now show visible labels,
and stock buttons carry the SKU. Checks: 184 unit tests, screens and
keyboard pass, CI and CodeQL success, live asset matches dist.

Payroll CSV, journal CSV, and posted-entry search now show visible
labels; empty journal import is disabled with a reason. Checks: 184
unit tests, screens and keyboard pass, CI and CodeQL success, live
asset matches dist.

SAF-T export now has From/To period controls, an in-period count, and
invalid-range blocking. Checks: 184 unit tests, screens and keyboard
pass, CI and CodeQL success, live asset matches dist.

Tax worksheet now shows the in-period entry count and warns on an
invalid date range. Checks: 184 unit tests, screens and keyboard
pass, CI and CodeQL success, live asset matches dist.

Reports now show the in-period entry count and warn on an invalid
date range. Checks: 184 unit tests, screens and keyboard pass, CI and
CodeQL success, live asset matches dist.

SAF-T escaping and inclusive period boundaries are covered by a new
unit test. Checks: 185 unit tests, screens and keyboard pass, CI and
CodeQL success, live asset matches dist.

UBL download buttons now carry the invoice number. Checks: 185 unit
tests, screens and keyboard pass, CI and CodeQL success, live asset
matches dist.

Audit export now shows the activity count and empty-state reasons.
Checks: 185 unit tests, screens and keyboard pass, CI and CodeQL
success, live asset matches dist.

Trial balance CSV now respects the as-at end date. Checks: 185 unit
tests, screens and keyboard pass, CI and CodeQL success, live asset
matches dist.

Reports tax summary now uses the selected period. Checks: 185 unit
tests, screens and keyboard pass, CI and CodeQL success, live asset
matches dist.

Aged receivables and payables now age as at the selected end date.
Checks: 185 unit tests, screens and keyboard pass, CI and CodeQL
success, live asset matches dist.

Account ledger now respects the as-at end date. Checks: 185 unit
tests, screens and keyboard pass, CI and CodeQL success, live asset
matches dist.

Aging boundary and CSV escaping are covered by a new unit test.
Checks: 186 unit tests, screens and keyboard pass, CI and CodeQL
success, live asset matches dist.

Recheck after the period legs: lint 0 warnings and 0 errors on 187
files, links 42 files and 32 links with 0 problems, bundle 242.9KB gz
of 350KB, README current, resource use current, 166 third-party
notices current.

Accessibility and design recheck: journal light, journal dark RTL and
playground each 0 violations; all 8 light and dark design shots pass.

## Manual QA 28 Dec and fixes
- Manual pass 03:20 PKT, 1920x959, all 13 sections: no blank pages or crashes, seeded values correct.
- Fixed: journal Remove column clipping, sidebar double highlight, Create menu persistence, City Supplies seeded as Supplier, disabled buttons now visibly disabled.
- Checked in code: document Add reason, recurring due count, cashflow seeded January due dates (unit test), ytd/ABN strings absent. Treat remaining QA items as leads to verify live on a clean profile.
- CI and CodeQL success verified for 9a262e4 on 28 Dec 2026. Erase-all-books wording not present in current code.
- Accessibility recheck after visible dropdown labels, 28 Dec 2026: journal light, journal dark RTL, playground each 0 violations.
- app.ledgink.com rechecked 28 Dec 2026: public fetch could not resolve it. Still unverified, not approved, do not use.
- Open issues rechecked 28 Dec 2026: only human gates #2 timing, #3 phone/Urdu, #4 trademark. README, notices (166), resource use current.
- Live asset verified 28 Dec 2026: production index-F1RP3L-7.js matches dist.
- Design shots rechecked 28 Dec 2026: all 8 light/dark pass.
- Gemini road Phase 1, 28 Dec 2026: batch files zero, zero lint disables, README honest 170+ tests (171 actual), lint 0/161.
- Gemini road progress, 28 Dec 2026: batch zero, zero disables, server logout/balance/login guard, input/output tax, WHT/TDS, categorise roles, fonts 46->9, UBL categories. Main 363b6e3, 174 tests.
- Gemini road 2, 28 Dec 2026: cashflow opening, bank seed reconciles, save failures surfaced, structured IDB entries, FX foreign/rate, accountId stamp. Main ee1bdb4, 176 tests, Wiki 176.
- CI/CodeQL success on ec97c8f, 28 Dec 2026. 178 tests.
- A11Y/design recheck 28 Dec 2026: 0 violations light/dark RTL/playground, 8 design shots pass.

## 28 Dec evening
Atomic subledger, structured entries query, EN16931 elements, sync cursor,
lazy tesseract OCR, panels split. Projects board updated as InamAliSher.
Trademark max-dig verdict keep+watch. Open: human timing, phone/Urdu,
release approval, JournalScreen/ScreenPanels split.
