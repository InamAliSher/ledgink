# Ledgink

Double-entry books in permanent ink. Global local-first open-source accounting.

Status: Phase 0 scaffold (23 Dec 2026). Journal first, dashboard last.
This is a prototype, not a product yet: no server, no sync, no auth.
A local draft is labelled local, and queued is never labelled posted.

## Run

```sh
npm install
npm run dev
```

## Check

```sh
npm test        # money core: exact bigint parser, exponents, properties
npm run check   # import guards: Motion via m + LazyMotion, no Number() on money
npm run build   # typecheck + production build
```

Try `?locale=ur-PK` for the Urdu RTL smoke and `?theme=dark` for dark.
Routes: `#/journal`, `#/playground`.

## Settled shape

TypeScript end to end, React + Vite, Tailwind v4 OKLCH Ledger Ink tokens,
React Aria primitives, Motion via `m` + `LazyMotion strict` with
`reducedMotion="user"`, signed bigint `amount_minor` (debit +, credit -),
append-only journal, tax as data-only country packs later.

See `docs/PHASE0.md` for the exit proof and `docs/RESOURCE-USE.md` for
which inventory resources actually changed what. Name status: `TRADEMARK.md`.
