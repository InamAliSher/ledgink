![Ledgink](brand/b-proofline-l/lockup.svg)

# Ledgink

Double-entry books in permanent ink.

Global, local-first, open-source accounting. Keyboard-first journal entry,
exact money, append-only posting with a hash chain, tax as data, RTL-ready (Urdu in native review)
and dark mode from day one. No account, no server, no tracking: your books
live in your browser and export as one JSON backup.

## Try it

```sh
npm install
npm run dev
```

Open the journal, click a cell, and type. Press `?` for shortcuts.

- Arrows / Tab move, type to edit, Enter commits down, Esc cancels
- `Alt+B` fill balancing amount, `Alt+D` duplicate, `Alt+C` create account
- `Alt+T` add tax lines from the country pack (AU, PK, GB, IN)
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

## Honest limits

Single device for now: data lives in local storage, export/import is the
backup. Server sync, SQLite/Docker packaging, reports, invoicing and
filing returns are later phases. Tax packs are starter data, not tax
advice. Trademark and domain are not cleared yet.

Phase notes live in [docs/PHASE0.md](docs/PHASE0.md) to
[docs/PHASE5.md](docs/PHASE5.md); which research changed what is in
[docs/RESOURCE-USE.md](docs/RESOURCE-USE.md). Commits are signed; see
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
