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

Sign your commits so GitHub shows Verified, and sign off for the DCO
(`git commit -S -s`). One logical change per commit: build, verify,
then push.

Commit subjects follow
[Conventional Commits](https://www.conventionalcommits.org/):
`type(scope): imperative summary`, lowercase type, no trailing period,
72 characters or fewer. Types: `feat`, `fix`, `docs`, `refactor`,
`test`, `perf`, `ci`, `chore`, `build`. Scopes name the area, for
example `journal`, `bank`, `sync`, `i18n`, `a11y`, `core`, `readme`.
Describe what changed for the reader, never internal process, ticket
batches or planning labels. Breaking changes use `!` after the scope
and a `BREAKING CHANGE:` footer.

Public surfaces (issues, pull requests, commit messages, docs, Wiki)
use a professional maintainer voice. Never quote private chat or
internal instructions, and never use internal process language in
public. Decisions are stated plainly, for example "Closed by
maintainer decision on 31 Dec 2026."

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
