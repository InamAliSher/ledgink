# Contributing to Ledgink

Ledgink is double-entry books in permanent ink: global, local-first,
open-source accounting. The journal is the product.

## Ground rules

- Exact money only. Amounts are signed bigint minor units; debit
  positive, credit negative. No floats for money, ever.
- Posted entries never edit. Corrections are reversals.
- Tax is data. Country behaviour lives in versioned packs, never in
  core branches.
- Honest states. Queued is not Posted; local is not synced.
- Tests prove it. Unit tests for core, keyboard contract and axe for UI.

## Running locally

```sh
npm install
npm run dev
npm test
npm run test:keyboard
npm run test:a11y
```

## Commits

Sign your commits so GitHub shows Verified. Keep one leg per commit:
build, verify, then push.
