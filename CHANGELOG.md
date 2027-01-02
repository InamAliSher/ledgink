# Changelog

All notable changes to Ledgink are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the
project aims to follow [Semantic Versioning](https://semver.org/)
from its first release.

## [Unreleased]

### Added

- User-facing promise failures are no longer silent: a language
  dictionary that fails to load retries a bounded number of times
  and then announces that English is shown for now, the Urdu font
  chunk falls back quietly, a bank statement file that cannot be
  read says nothing was imported, and a hash-chain verification
  that fails replaces any stale result with a localised failure.
  Three new strings in every language; dictionaries hold 1,473
  strings each.

- Caught errors now announce through the catalog: catalogued core
  errors localise as before, while raw browser, storage or network
  error text is replaced by a localised fallback instead of showing
  untranslated technical text, and a guard bans raw error messages
  in status setters. Balance assertions write before they show, a
  restore whose approvals and inbox could not be saved says so, a
  missing pre-replace snapshot is announced, the accepted-command
  log reports when it could not be stored, and a rejected autosave
  lock falls back to saving directly instead of dropping the save.
  Three new strings in every language; dictionaries hold 1,470
  strings each.

- Storage-write failures are now honest and localised: workflow
  approvals and inbox announce when a save could not be stored on
  this device (the typed label stays for a retry, and ids come from
  the app helper so they work on non-secure self-host origins),
  feedback persistence reports failure without showing unsaved items
  as saved, and a receipt whose text cannot be stashed for the
  draft says so instead of blaming the image. Locking never shows
  a raw storage error and verifies the encrypted copy before plain
  copies are removed; unlocking distinguishes a wrong passphrase
  from a restore failure and keeps the locked copy until the plain
  restore reads back exactly. Five new strings in every language;
  dictionaries hold 1,467 strings each.

- Per-company storage keys now all derive through the validated
  company-key helper, so a corrupt active-company value cannot
  become part of a key; a guard bans local reimplementations.
  Copying a payment request shows Copied only after the clipboard
  write resolves, with a localised failure message otherwise.
  Cross-tab messages are shape-validated before use, and every
  file reader handles abort as well as error. Email drafts are
  bounded and lone surrogates in stored text can no longer crash
  the mailto link. Document balances compute once per row, and
  Intl date, number and list formatters are cached and reused
  instead of rebuilt per row. One new string in every language;
  dictionaries hold 1,462 strings each.

- JSON parsing now sits behind audited borders only: encrypted
  sync files and locked books parse through one capped envelope
  parser that refuses corrupt or wrong-shape text cleanly, the
  server skips corrupt stored rows instead of failing whole list,
  backup and sync responses (the sync cursor still advances), and
  autosave no longer re-parses its own serialised books twice per
  save. A guard pins the parse sites to the audited modules.
  Editable document and opening-balance rows carry their own ids,
  and read-only lists key rows by identity instead of render
  index, so removing or reordering a row cannot shift another
  row's input state onto it; a guard bans index keys. Resource
  cleanup is centralised and guarded: downloads share one helper
  that revokes its object URL after the click, the camera stops
  even when barcode detection throws, the relay timeout covers
  the response body (not just headers) with the reader lock
  released and unread bodies cancelled, and event listeners are
  removed or registered once.

- Thrown-error localisation now covers non-literal throws too:
  a named-constant throw must hold a catalogued message, ternary
  branches must each be catalogued, and silent empty errors and
  rethrows are pinned by count so a new one fails the guard first.
  Validation issue messages joined the catalogued-literal guard.
  Balance assertions and stored-timestamp validation moved out of
  the storage module, and pure journal-grid helpers moved out of
  the journal screen; both size guards tightened with the new
  headroom. An input-bounds guard now rejects oversize numeric
  length caps, file inputs without an accept list (the attach-file
  input excepted), password inputs without autocomplete, and native
  number inputs that would bypass locale decimal parsing.

- The command palette, document line editor, account suggestions
  and saved feedback list render bounded rows (feedback searches
  before its cap, so every item stays deletable), low-stock items
  are computed once per render, and a guard now proves every
  string that reaches the localisation helper through a variable
  (palette, module, payroll, Peppol, leave, help and proposal
  strings) is in the catalog.

- FX revaluation and payroll idempotency keys are now bounded
  fingerprints (prefix plus a 128-bit SHA-256 digest) instead of
  joining every document id or employee name, so keys no longer
  grow with the batch. Entries posted under the old unbounded keys
  are still recognised as duplicates, and a duplicate payroll
  import now announces instead of appending the same entry again.
  One new string in every language; dictionaries hold 1,461
  strings each.

- The journal grid rendering moved into its own component, so the
  journal screen keeps headroom under its size guard (tightened
  from 600 to 540 lines) without changing behaviour. Announcement
  localisation guards now also cover the bank statement file note
  and every status surface, which must render through the catalog.

- The chart of accounts, fixed assets, bank rules, budgets,
  inventory (including adjustment history), projects and recurring
  invoices render at most 200 rows; beyond that a search box
  filters before the cap, so every row and action stays reachable,
  with a localised hidden count. Contact invoice and bill balances
  are computed in one pass over documents instead of one scan per
  contact, and stock adjustment history is computed once per
  render.

- The journal grid renders a focus-following window of at most
  200 rows; arrow keys and Page Up/Page Down move the window so
  every row stays editable, with a localised row-range note, and
  totals and validation still cover the full entry. The reports
  account ledger and period-close checklist are computed once per
  render instead of repeatedly. One new string in every language;
  dictionaries hold 1,460 strings each.

- Recurring templates and cash and bank balances render at most
  200 rows; beyond that a search box filters before the cap, so
  every template stays loadable and removable and every balance
  stays reachable, with a localised hidden count. Template names
  and lines per template are bounded on restore and on save, with
  trimming announced instead of silent, and stored templates are
  never dropped for count. Bank balances are computed once per
  render instead of once per cash account. Three new strings in
  every language; dictionaries hold 1,459 strings each.

- Receiving, UBL, payment-link, FX revaluation and companies
  action lists render at most 200 rows; when a list is larger a
  search box filters before the cap, so every action stays
  reachable, and FX posting still covers every row. Report
  account rows, tax summary rows and account-ledger buttons cap
  the same way with search beyond the bound. The cash movement
  chart shows the latest 14 bank movements and ignores a corrupt
  limit instead of rendering unbounded bars.

- Document and opening-balance editors stop adding rows at the
  200-row render bound, and document preview/print lines cap
  rendered rows with a localised hidden count while totals still
  cover every line. Report pack sections cap rendered rows the
  same way; net profit and retained earnings always show, and
  seed account labels read in the interface language.

- Select menus and contact/employee suggestions render at most
  200 options, with folded search inside large menus and
  typed-text matching in suggestion lists, so every option stays
  reachable without rendering the whole book. The selected
  option is always present. Statement previews cap rendered
  rows with a localised hidden count; the balance due still
  covers every document.

- User-data lists render at most 200 rows with a localised
  "showing the first N of M" count when more are hidden, so a
  large book cannot freeze a panel; totals and exports still use
  the full collection. Native date and month inputs carry
  1900–9999 bounds, enforced by guard tests.

- Attachment appends stop at the same per-list cap restore
  enforces, filenames are bounded and control-free, empty files
  are refused, and read errors are announced instead of failing
  silently. Stored companies, preferences, snapshots, feedback,
  balance assertions and locked payloads are size-capped before
  parsing, so a corrupt or crafted record cannot be buffered
  whole. Decimal inputs align at one length with a decimal
  keyboard, search inputs at one length with search semantics,
  enforced by a guard test. Two new strings in every language;
  dictionaries hold 1,456 strings each.

- Sync command logs are capped by total text size before parsing
  and by command count in merge, review, ancestry and outbox
  paths, so an oversize log is refused rather than buffered. Bank
  statement paste, migration preview and every other panel text
  input and textarea now carry a length cap matched to the value
  they hold (names, descriptions, amounts, searches, links and
  credentials), enforced by a guard test over all panels.

- Payroll and timesheet imports are capped by size, row count, field
  length and error-list length, with truncation reported, and their
  textareas are bounded; the receipt text area is capped at the
  parser limit. The service worker caches only the offline shell
  (hashed assets, icons, manifest), ignores query variants and
  caches navigation responses only when they are HTML. Logo upload
  is type-checked, read errors are announced, the stored value is
  sanitised before use, and profile fields cannot exceed restore
  caps. Backup restore refuses oversize bundles before parsing and
  caps restored collections; the self-host server streams request
  bodies under a byte cap and validates document shape on write
  and restore. Three new strings in every language; dictionaries
  hold 1,454 strings each.

- Workflow, relay and import caps: approval and inbox lists are
  capped by count, field length and stored payload size, with
  duplicate identifiers keeping the first record, and webhook and
  statement exports are row- and payload-capped. Relay requests
  time out, and relay responses are capped by body size, item
  count and cipher size before anything is applied. Chart and
  journal CSV imports are capped by size, row count, field length
  and error-list length, with truncation reported. Restored
  attachments derive mime and size from their data, must carry
  canonical base64 within the attach size cap and a real digest
  when a hash is stored, and are count-capped per list. Three new
  strings in every language; dictionaries hold 1,451 strings each.

- Import caps: bank statement import (CSV, CAMT.053, MT940 and OFX)
  is capped by size, line count, description and identifier length
  and error-list length, with truncation reported instead of
  silently dropping lines; an oversize statement file is refused
  before reading. Receipt OCR refuses oversize images by bytes and
  pixels before either engine runs, and receipt text and vendor
  output are capped. Only an exact known "#/<section>" hash opens
  a section (unknown hashes keep the current section instead of a
  phantom page, and the motion playground needs its exact hash).
  Migration preview reads a capped sample and says when it is
  limited. Four new strings in every language; dictionaries hold
  1,448 strings each.

- Storage-access borders: only a safe payment link is persisted or
  restored (credential-bearing values never reach storage), company
  switching and adding respect the stored-list cap and report
  storage failure instead of reloading into a lost company, backup
  and encrypted-sync files are size-capped before reading with
  corrupt files refused cleanly, and demo reset clears every owned
  storage key (including legacy payment-link, employee and leave
  keys and session storage) and waits for IndexedDB deletion
  before reloading synthetic books.

- IndexedDB entry rows now share one validated border: corrupt or
  duplicate-sequence rows are isolated with the first valid row
  winning, on save and on load. Attachment blobs saved through the
  IndexedDB fallback load from IndexedDB when OPFS is unavailable.
  Local feedback items are length-capped without splitting emoji.
  Locked payloads refuse prototype keys instead of silently losing
  rows. The self-hosted server validates real lock and entry dates,
  entry amounts and identifiers, grant viewer and duration, the
  exact encrypted-envelope shape and sync cursors. Journal paste is
  capped by size, rows and field length with a truncated flag.

- Stored preferences, the company list and balance assertions now
  sanitise corrupt records instead of crashing or emptying the
  whole list: a null preferences value falls back to defaults, a
  bare-string company list no longer becomes a one-character
  company, duplicate and control-character company names drop, and
  assertions are scoped per company (legacy unscoped assertions are
  adopted once into the active company) with impossible dates and
  non-integer amounts refused. Encryption at rest now locks the
  IndexedDB bundle and entry rows and clears attachment blob
  copies as well as localStorage state, refuses to overwrite an
  existing locked copy, asks before unlocking over plain-text
  books, and autosave cannot rewrite plain books while locked.
  Sync borders validate the exact envelope shape before decrypting,
  command logs reject corrupt rows and oversize logs, malformed
  commands never merge or accept, entry drafts refuse impossible
  dates, zero lines and numeric amounts, and foreign-currency
  commands are skipped instead of posting at face value. Three new
  strings in every language; dictionaries hold 1,444 strings each.

- Approvals and the document inbox now isolate corrupt stored
  records: one bad approval drops alone instead of emptying the
  list, and corrupt JSON in one collection never empties the
  other. Stored dates in years below 100 (such as 0099-01-15) now
  display, subtract, post and parse as themselves instead of
  mapping onto 1900-1999. Recurring intervals are capped at about
  100 years, so a corrupt huge interval can no longer overflow
  date arithmetic or truncate the next year, and a template due
  near year 9999 generates once without duplicates. The Peppol
  readiness score is 0 with no checks (never NaN), an invoice
  with no lines passes neither line check, and impossible or
  reversed issue/due dates are not ready.

- Restoring saved books now sanitises corrupt records one by one:
  a single bad entry, document, bank line, stock item, asset,
  budget, recurring template or approval is dropped instead of
  making the whole bundle unreadable, non-finite quantities and
  impossible timestamps are rejected, and activity and attachment
  hashes survive a restore. A corrupt or far-future last-export
  timestamp no longer suppresses the weekly backup reminder.
  Inventory margin is computed exactly from minor units, so very
  large prices cannot render a NaN margin, and low-stock ignores
  non-finite quantities and thresholds.

- Chart import now reads role labels and common export type words
  (Expenses, Accounts receivable, Bank), infers seed-chart ranges
  (1010 cash, 1100 receivables, 1200 inventory) instead of calling
  every 1xxx account a fixed asset, and skips unknown roles and
  second control/tax accounts with a reported reason instead of
  silently reclassifying or shadowing them; codes compare
  numerically, so 01010 cannot shadow 1010. The pay-page payload
  uses the same https/no-credentials link border as payment
  requests, carries invoice and amount as query parameters that
  survive an existing query string or fragment, and refuses blank
  invoices and non-positive amounts; cashflow scenarios round the
  exact cumulative total and improve/worsen a losing week in the
  right direction. Receipt parsing keeps the grand total when
  total-tax, total-items or cash/change lines follow it, reads a
  later valid date past an impossible or card-expiry date, prefers
  a date-labelled line, and keeps a refund total negative. Relay
  borders refuse credential/query/fragment server addresses, bad
  room, token or cursor values and malformed envelopes or
  responses before anything is sent or applied. Four new strings
  in every language; dictionaries hold 1,441 strings each.

- Tax worksheet boxes net reversals and credit notes against their
  own box (sales/output, purchases/input, wages, withholding)
  instead of inflating the opposite box, and the wages box reads
  the salaries account rather than the first expense account. FX
  conversion refuses unreadable currency exponents, FX payments
  refuse non-invoice/bill kinds and non-positive amounts, and an
  unreadable revaluation rate yields no rows instead of throwing
  while typing. Payment links with embedded credentials are
  refused, so a user:password link is never stored or copied into
  a payment request. A future-stamped hourly snapshot (clock moved
  back) no longer suppresses new snapshots indefinitely. Three new
  strings in every language; dictionaries hold 1,437 strings each.

- Posting borders now validate what they post. Loan payments must
  balance with positive principal, mileage and timesheet amounts
  must reach one minor unit at a positive rate, leave balances and
  hours must be sane hundredths, stock items reject negative cost
  or quantity while inventory valuation stays signed, and budgets
  need a real month and a positive amount. Goods receiving values
  each purchase-order line at its own ex-tax net, so mixed
  tax-inclusive and tax-exclusive orders receive correctly, credits
  the chart's goods-received clearing account even when renamed,
  and refuses zero or negative lines. Stored-date arithmetic
  (cashflow forecast, reminders, aged balances, bank matching)
  goes through one validated day-difference helper, so an
  impossible stored date is skipped instead of rolling into a
  different real date. Six new strings in every language;
  dictionaries hold 1,434 strings each.

- Announcement templates now resolve by their own literal text, so
  a generic template cannot swallow a specific announcement
  ("Unknown tax code: …", "Skipped: …") and leave it in English; a
  guard instantiates every template and proves its translation is
  the one rendered. Impossible stored dates (2027-02-31) no longer
  roll over into a different real date on screen or in recurring
  invoices. Payroll import and journal building reject negative
  amounts and unbalanced rows instead of dropping lines. Small
  fixed assets spread depreciation remainder minor units exactly,
  never posting a zero month, and book value stops at salvage.
  SAF-T export strips XML-invalid control characters, dates the
  system entry from when it was posted, omits zero lines and keeps
  exact totals. Three new strings in every language; dictionaries
  hold 1,428 strings each.

- Bank statement imports (CAMT.053, MT940 and OFX) now reject
  impossible calendar dates and statements in a currency other
  than the books currency instead of importing them at face
  value. MT940 reversal marks (RC/RD) and the optional funds code
  read correctly, expected (EC/ED) entries are reported as not
  booked yet rather than imported, two-digit years pivot at 1970,
  and a CAMT reversal flag never flips a sign the credit/debit
  indicator already carries. Recurring invoices catch up every
  missed period in one run, each draft dated its scheduled date
  on the chart's revenue-role account. Two new strings in every
  language; dictionaries then held 1,425 strings each.

- UBL e-invoice export now reconciles for every tax kind. Inclusive
  lines export their tax-exclusive net amount, reverse charge
  exports category AE at 0% with the VATEX-EU-AE reason and no VAT
  charged, withholding sits in WithholdingTaxTotal outside VAT and
  only reduces the payable amount, negative (credit) lines carry
  signed net and tax (and a negative inclusive line now posts
  balanced), and part payments export as PrepaidAmount. Line,
  tax-subtotal and monetary totals share the same per-code tax
  breakdown as document totals, with a guard test covering every
  shipped country-pack code, positive and negative.

- Typed money now parses in the interface language everywhere:
  every amount field passes its locale to the money parser, so a
  German reader typing 1.234,56 (or an expression such as
  120*1,1) gets the amount they meant instead of a regrouped one,
  and the same comma stays grouping in decimal-point locales.
  Document preview totals follow the same rule, and a guard test
  keeps every UI money parse locale-aware.

- European spreadsheet CSV now works end to end. One CSV parser
  serves bank, journal, paste, payroll, chart, timesheet and
  migration imports: it strips a BOM, detects comma, semicolon or
  tab delimiters, only opens a quoted field at the start of a
  field, and reads decimal-comma amounts exactly (1.234,56).
  Import headers are recognised in every interface language, and
  bank and journal import dates must be real calendar dates.
  Exports follow the interface language: decimal-comma locales
  get semicolon-delimited files with decimal-comma amounts and
  localised headers, and a negative amount stays a plain number
  while plain text starting with a formula leader stays
  neutralised. One obsolete string removed; dictionaries hold
  1,423 strings each.

- First paint now respects the saved language: the pre-paint script
  validates the saved locale against the known-locale table and sets
  lang/dir before the bundle loads, so a returning Urdu or Arabic
  reader no longer sees an English left-to-right shell. The page
  carries a loading placeholder and a no-JavaScript message stating
  that books stay on the device. Audit, activity and webhook-log
  CSV exports localise their headers (and stored activity and
  generated description text) in every interface language, while
  machine values such as hashes, ISO dates and amount_minor
  integers stay byte-identical. The receipt panel now states
  plainly that on-device OCR reads English text only and that
  pasted text is the route for other languages. Eleven new strings
  in every language; dictionaries grow to 1,424 strings each.

- The installed app's share target now lands somewhere useful:
  shared title, text and a safe web link open Settings, prefill the
  local feedback box for review, and are removed from the address
  bar so a reload cannot duplicate them. The Settings capture camera
  reads a receipt image on-device and hands the text to the Bills
  receipt draft (which also offers camera capture directly), instead
  of accepting a file and doing nothing. Saved local feedback is now
  listed under the form and each item can be deleted; corrupt stored
  feedback is ignored rather than breaking the panel. Seven new
  strings in every language; dictionaries grow to 1,413 strings
  each.

- Dictionary parity is now exact and guard-enforced: the keyboard
  help action descriptors and key names (arrows, type, editing,
  delete, backspace, at last cell) localise in every language, two
  stale Urdu keys superseded by newer wording were removed, and
  each on-demand dictionary must match the Urdu catalog key for
  key. Base-currency options name each currency in the interface
  language via Intl.DisplayNames (code first, stored value
  unchanged). The installed-app manifest follows the selected
  language: the app writes a localised manifest (description,
  lang, dir, shortcut names, screenshot labels) to Cache Storage
  and the service worker serves it, with the static English
  manifest as fallback. Dictionaries grow to 1,406 strings each.


- Display counts now select plural forms as well, not only
  announcements: payroll preview employees, recurring due-today
  and interval, posted entries in period (reports and tax
  worksheet), SAF-T and bank-rules matched-of-total, paste rows,
  setup preview rows, command palette count, the backup summary
  (composed from plural parts joined with Intl.ListFormat),
  reminder days overdue in the panel and the reminder email,
  apply-with-errors and sync merged/posted/refused counts all use
  Intl.PluralRules in every language. Units render with Intl unit
  style (leave hours, asset years/months, storage and attachment
  kilobytes/megabytes, logo limit, cashflow weeks) instead of
  hardcoded Latin suffixes, aged bucket ranges format their
  numbers per locale, and remaining hardcoded numerals (default
  contribution percent, example journal lines, low-stock
  threshold, passphrase length) format through the locale too.
  Native date/month inputs carry the interface language, the page
  meta description follows the selected language, and the
  trial-balance CSV uses the currency exponent with localised
  headers and seed account labels. Guard tests ban display count
  templates, unit suffixes, raw count fills and unallowlisted
  hardcoded numerals. Dictionaries consolidate to 1,382 strings
  each as display templates move into plural forms.

- Count announcements now select plural forms too: pasted rows,
  bank lines imported, payroll employees, accounts imported,
  journal lines loaded, recurring drafts created, sync outbox and
  accepted/refused commands, and the hash-chain entry count use
  Intl.PluralRules in every language instead of an English noun
  with a formatted count. Error lists join with the language's own
  list separator (Intl.ListFormat) after each error localises, so
  no hardcoded "; " or ", " join remains in display code. Core
  display sorts (report lines, project totals, low-stock SKUs,
  categorise matched words, tax codes) take the interface locale
  and collate by it; ISO-date and identifier sorts stay
  deterministic. User-typed names and descriptions render inside
  <bdi> isolation and mono codes isolate in RTL, so trailing
  numbers no longer jump ends in Urdu/Arabic. Guard tests cover
  each class. Dictionaries consolidate to 1,392 strings each as
  announcement templates move into plural forms.

- Count messages now use each language's own plural rules
  (Intl.PluralRules): attachments, journal lines, drafts,
  unmatched and overdue counts, loan payments, audit/activity
  download counts, cell errors and the bank unmatched-lines
  review note carry zero/one/two/few/many/other forms where the
  language has them, instead of an English one/other choice.
  Display lists join with Intl.ListFormat (employee names,
  matched words, currencies, chart templates and accounts,
  cashflow scenarios, low-stock items), percents render with
  Intl percent style (Peppol readiness, price-list margin,
  categorise confidence), and label-plus-value fragments across
  contacts, assets, documents, payroll preview, trial-balance
  assertions, receipt draft, projects, budgets and inventory
  are single fill templates so word order follows the language.
  Guard tests keep hardcoded comma joins, raw percent suffixes
  and fragment concatenation out of display code.

- Activity, stock-history, autosave, snapshot and backup
  timestamps now render in the reader's own timezone and
  language instead of raw UTC text. Receipt text parsing reads
  Urdu, Arabic-Indic and Devanagari digits, decimal commas and
  vendor/total labels in every interface language. The setup
  example formats its row count and cashflow money for the
  interface locale and base currency, document kind labels are
  no longer lower-cased (German nouns keep their capital), and
  guard tests keep raw UTC timestamp slices and label
  lower-casing out. Dictionaries grow to 1,418 strings each.

- Non-money decimal inputs (quantities, hours, rates, counts,
  asset life, recurring interval) now share one parser: Urdu,
  Arabic-Indic and Devanagari digits, the Arabic decimal
  separator, grouping spaces and a decimal comma all read
  correctly, with comma-versus-grouping resolved by the
  interface locale. FX rates, timesheet hours and mileage
  kilometres parse as exact rationals and store canonical
  Latin dot-decimal text; plain money amounts with a decimal
  comma ("12,50") read as twelve fifty, never 1250. Search and
  matching fold Unicode text — accents, ß, Arabic-keyboard
  ي/ك/ه variants, harakat and non-Latin digits — across account
  ranking, SKU/barcode search, the command palette, bank rules
  and matching, categorisation, contacts, documents, posted
  entries and trial-balance filters, with guard tests keeping
  raw `Number()` parsing and lower-case-only search out.


- Bank matching and categorisation now tokenise Unicode text, so
  Urdu, Arabic and accented descriptions match on whole words
  instead of ASCII fragments. Paste header matching and company
  slugs keep Unicode letters, display-name sorting uses numeric
  locale collation, and the command palette filter is shared
  between the shell and core with localised matching.

- Embedded values in catalog messages now format for the
  interface language at render: ISO dates and year-month periods
  in activity records and core errors read as localised dates,
  and leave hours, exchange rates, mileage and stock deltas use
  the locale decimal separator without rounding the stored
  precision. Identifiers such as tax-pack versions and entry
  numbers stay raw. Paste compound errors (side label plus core
  error) and the per-line unknown-tax-code error resolve through
  the catalog, and the guard test now audits the non-announce
  status surfaces too — sync status, receipt and leave notes,
  barcode scan note, hash-chain result, feedback status and
  per-line errors.

- Every status announcement now resolves through the message
  catalog: a guard test audits all announcement call sites so a
  raw English announcement cannot ship, and announcement values
  that carried raw English now localise too — seed account
  labels inside message templates, the role name, country names
  in tax announcements, budget and loan months, the period-lock
  date, and backup summary counts and saved date.

- The timesheet-to-invoice handler now announces in the interface
  language (row errors localised individually, skipped rows through
  the catalog) and formats line amounts with the currency exponent,
  so zero- and three-decimal currencies are exact. Development
  linting moves to oxlint 1.100 with zero warnings.


- The recent-activity table header now reads "Entry total" in every
  interface language, matching the debit total it shows, and the
  cash movement chart plot is taller so signed bars stay readable
  and proportional, with a screen check guarding both. Each
  on-demand dictionary grows to 1,416 strings.

- Country, tax-pack and tax-number labels now read in the
  interface language: country names come from CLDR region names
  (`Intl.DisplayNames`), tax-pack and tax-number labels resolve
  through the catalog (official acronyms such as ABN, GST and VAT
  stay unchanged), and the journal jurisdiction chip, company
  settings and tax overview all use them. Search and filters match
  the localised text on screen as well as the stored English
  source, and contact, account and country lists sort with a
  locale collator. Each on-demand dictionary grows to 1,403
  strings.

- Generated journal descriptions now resolve through the message
  catalog at every display site (posted entries, account ledger,
  work queue, bank lines, document preview and email drafts):
  document payments and tax lines, goods received, stock and COGS,
  mileage, expense claims, assets, FX, payroll, loans, reversals,
  year-end close and demo seed entries read in the interface
  language, while stored English source and user-typed descriptions
  stay unchanged. Seed chart account names display-localise only on
  an exact seed label, so renamed accounts keep their name. The
  cash movement chart draws bars from a visible zero line in a
  separate plot area, with date and amount labels below it, and the
  sidebar tagline and fold control align with the navigation. Each
  on-demand dictionary grows to 1,374 strings.

- Peppol, paste-preview and hash-chain localisation: the Peppol
  readiness panel, the journal paste-preview dialog, the hash-chain
  verification result, the report-pack tax label, payslip preview,
  barcode search, bank-rule and payment-link notes, the tax
  overview heading, project and budget labels now resolve through
  the message catalog in every interface language. Guard tests
  cover mixed JSX text beside expressions, ternary display text,
  core label lists rendered through the catalog, and placeholder
  parity in every dictionary. Each on-demand dictionary grows to
  1,291 strings.

- Placeholder and activity-log localisation: example and required-
  format placeholders (receipt, journal and payroll import,
  timesheet, chart import, balance assertion and command log) now
  resolve through the message catalog in every interface language,
  with CSV and JSON format tokens kept in English and labelled as
  required or example-only. Activity-log entries render through
  the same catalog at both display sites, and the receipt note
  re-localises when the language changes. Guard tests cover bare
  English placeholders and every recorded activity literal. Each
  on-demand dictionary grows to 1,243 strings.

- Thrown-error and refusal localisation: every core thrown error,
  validation message and announcement now resolves through the
  message catalog, including compound refusals joined with
  semicolons, import and payroll summaries with skipped-row detail,
  and the payroll preview errors. A guard test catalogues every
  thrown, validation and announcement literal. Each on-demand
  dictionary grows to 1,226 strings.

- JSX-text localisation: loan schedule rows, the contribution
  calculator note and labels, the activity heading, the queued
  stamp, categorised-draft and camera-scan actions now resolve
  through the message catalog in every interface language, with a
  guard test against bare English JSX text. Each on-demand
  dictionary grows to 1,200 strings.

- Reminder, label and recovery localisation: invoice reminder
  drafts, interpolated aria-labels and titles, receipt field
  labels, the crash recovery screen and the default business-name
  fallback in SAF-T and UBL exports now resolve through the
  message catalog in every interface language, with a guard test
  against bare English aria-label and title text. Each on-demand
  dictionary grows to 1,188 strings.

- Generated-surface localisation: client statement HTML now carries
  the selected language and text direction, with translated headings
  and locale-formatted dates and money; document email drafts and
  payment requests use the same catalog. A guard test rejects
  locale-less number, date and time formatting. Each on-demand
  dictionary grows to 1,164 strings.

- Restore-confirm and playground localisation: destructive backup,
  snapshot and encrypted-book restore confirmations, the backup
  summary text, tax worksheet titles, notes and box labels, and the
  motion playground now resolve through the message catalog in
  every interface language, with a guard test over every confirm
  dialog. Each on-demand dictionary grows to 1,146 strings.

- Announcement and error localisation: action-handler status
  announcements and core error messages now resolve through the
  message catalog in every interface language, with a coverage
  guard over every message template. Each on-demand dictionary
  grows to 1,090 strings.

- Reports, settings and journal-chrome localisation: report checks,
  aged labels, period and module locks, roles, workflow approvals,
  setup tools, sync merge status, journal toolbar, notices and
  header now resolve through the message catalog in every interface
  language. Each on-demand dictionary grows to 907 strings, and a
  guard test rejects Urdu-or-English or RTL-or-English display-text
  ternaries anywhere in source.

- Documents and bank localisation: document actions, line labels,
  preview, bank reconciliation counts and report labels, proof bar,
  recurring, reminders, opening balances, audit export, work queue
  and cashflow week labels now resolve through the message catalog
  with translated templates in every interface language. Each
  on-demand dictionary grows to 765 strings. Remaining
  Urdu-or-English panel strings are in reports and settings.

- Shell localisation: navigation groups and items, density and
  motion options, Commands and Create menus, the demo banner and
  reset, the command palette (labels, hints and search), mobile
  navigation and the skip link now resolve through the message
  catalog in every interface language instead of Urdu-or-English
  only. Panel headings and catalog labels do the same. Each
  on-demand dictionary grows to 712 strings, with the coverage
  guard extended to palette, heading and catalog strings and a
  guard against Urdu-or-English string ternaries in the shell.
  A remaining set of panel strings is still Urdu-or-English only.

- Complete dictionary coverage for Arabic, Hindi, Indonesian,
  Malay, Spanish, French, German and Portuguese: the final 70
  strings added to each language (610 strings per language, every
  interface string), with the coverage guard now requiring full
  coverage and no orphan keys. Translations are in review, not
  native-reviewed.
- Deeper dictionary coverage again for Arabic, Hindi, Indonesian,
  Malay, Spanish, French, German and Portuguese: 96 viewer-role,
  reconciliation, company-settings, demo, document-status, inventory
  and payroll strings added to each language (500+ strings per
  language), with the coverage guard raised to match. Each language
  dictionary now loads on demand when that language is selected, so
  the initial bundle carries no unchosen dictionary. Translations
  are in review, not native-reviewed.
- Deeper dictionary coverage again for Arabic, Hindi, Indonesian,
  Malay, Spanish, French, German and Portuguese: 95 empty-state,
  import, feedback and statement strings added to each language
  (410+ strings per language), with the coverage guard raised to
  match. Translations are in review, not native-reviewed.
- Deeper dictionary coverage again for Arabic, Hindi, Indonesian,
  Malay, Spanish, French, German and Portuguese: 100 inventory,
  payroll, loans, mileage and relay strings added to each language
  (320+ strings per language), with the coverage guard raised to
  match. Translations are in review, not native-reviewed.
- Deeper dictionary coverage again for Arabic, Hindi, Indonesian,
  Malay, Spanish, French, German and Portuguese: 92 inventory,
  payroll, assets, budgets and sync strings added to each language
  (230+ strings per language), with the coverage guard raised to
  match. Translations are in review, not native-reviewed.
- Deeper dictionary coverage for Arabic, Hindi, Indonesian, Malay,
  Spanish, French, German and Portuguese: 91 journal, home,
  documents, bank, reports, tax and settings strings added to each
  language (140+ strings per language), remaining hardcoded
  aria-labels routed through the catalog, and a test guards minimum
  coverage with no orphan dictionary keys. Translations are in
  review, not native-reviewed.
- Deeper Urdu coverage: panel labels, placeholders and aria-labels
  across bank rules, budgets, categorise, chart import, expense
  claims, leave, mileage, payslips, Peppol, SAF-T, timesheets, UBL
  and other panels now route through the message catalog with Urdu
  translations, and a test guards that every catalogued string has
  an Urdu entry. Urdu remains in native review.

- Keyboard-first double-entry journal: exact bigint money, proof bar,
  append-only posting, hash chain, reversals, period and per-module
  locks, attachments with stored hashes.
- Documents: invoices, bills, quotes, orders, credit notes, recurring,
  statements, reminders, UBL e-invoice export, Peppol readiness check.
- Bank import (CSV, CAMT, MT940, OFX), rules, matching, reconciliation
  report with cleared/uncleared difference explained.
- Contacts, inventory, payroll starters, assets, loans, budgets,
  projects, multi-company and multi-currency books.
- Reports: trial balance with totals and filter, profit and loss,
  balance sheet, aged receivables/payables, cashflow, tax summaries
  for AU/PK/GB/IN/NZ packs, SAF-T export, audit CSV.
- Urdu RTL surfaces across journal, banking, documents, home, reports
  and settings (native review pending), dark mode, command palette.
- Local-first storage (IndexedDB), encrypted backup and relay sync,
  per-command merge review, optional self-host server (Hono + SQLite).
- Optional encryption at rest with passphrase lock, append-only entry
  rows, per-command sync outbox with ancestry checks, balance
  assertions, Urdu message catalog, release dry-run tooling.
- Live synthetic demo auto-deploying from `main`.

No release has been published yet; the first release will be tagged
here when it ships.

### Changed

- Company settings now hold country, base currency, tax pack, language
  and company profile (name, logo, address, phone, tax/business
  number); journal header shows jurisdiction instead of offering it
  per entry. Document pages separate Existing from New, home leads
  with the work queue, and demo/local-first wording is explicit.

### Fixed

- Lint warnings are cleared and now fail the lint step, CI runs the
  SPDX header check that local verification already ran (with a
  guard test against the two drifting apart), and browser tests may
  not hardcode calendar dates that age out of their windows.

- Recent-activity descriptions no longer clip while the table has
  spare width; the description column now takes the remaining
  width and truncates only when genuinely constrained. The cash
  movement chart description now matches its mid-plot zero line in
  every language, and displayed counts, quantities, periods and
  assertion dates are locale-formatted throughout (entry sequence
  and document numbers stay raw as identifiers).

- The backdated-journal warning, sync outbox/accepted command
  counts and attachment sizes now read in the interface language
  with locale-formatted dates and numbers, instead of interpolated
  English/Urdu pairs and a bare KB suffix. Each on-demand
  dictionary grows to 1,415 strings.
- Price-list margin, leave-balance rows and leave types, the
  retirement-contribution calculator heading, and payroll
  contribution/tax terms now read in the interface language
  instead of bare English fragments beside the values. Each
  on-demand dictionary grows to 1,410 strings.

- Dashboard panels that never loaded: the cashflow forecast and
  invoice reminders on the dashboard, the timesheet panel on
  invoices, the receipt panel on bills, price list and barcode
  search on inventory, and chart import on accounts now load with
  their section instead of leaving a loading placeholder on screen.
  A panel that fails to load says so in the interface language
  instead of loading for good, and the loading label itself is
  localised. Screen and end-to-end checks now fail if any loading
  placeholder remains after a section settles.

- Tax pack components carry chart roles instead of fixed account
  codes, with distinct tax receivable and withholding roles, so
  renumbered charts post output, input and withholding tax to their
  own accounts. Payroll tax withheld posts to withholding payable,
  and bank, asset, FX revaluation, work queue and close checklist
  accounts resolve from the chart the same way.

- System journal builders (documents, payments, FX, inventory,
  loans, expenses, mileage, super, receiving, year-end close)
  resolve accounts by chart role, so renumbered charts post to
  the right accounts.

- Panels use the local calendar date instead of UTC, tax worksheet
  resolves wages/withholding accounts by role from the company chart
  and gains This month / This year period presets, and period/status
  strings join every interface dictionary.
