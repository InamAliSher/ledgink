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

## Licence and sign-off

Ledgink is Apache-2.0 (see [LICENSE](LICENSE) and [NOTICE](NOTICE)).
The Ledgink name and branding are not licensed; see
[TRADEMARKS.md](TRADEMARKS.md).

Contributions use the Developer Certificate of Origin, not a CLA.
Sign off every commit with `git commit -s`, which adds:

    Signed-off-by: Your Name <you@example.com>

See [DCO.md](DCO.md) for the full text. The DCO check on pull requests
verifies the sign-off.

Accessibility barriers are bugs. See [ACCESSIBILITY.md](ACCESSIBILITY.md)
before changing keyboard, focus, colour or motion behaviour.
