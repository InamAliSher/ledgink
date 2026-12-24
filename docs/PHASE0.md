# Phase 0 exit proof — 23 Dec 2026

Scope: scaffold, tokens, motion playground, ur-PK smoke, money parser + tests.

## What exists

- Shell with sidebar, journal route, motion playground route, View Transition
  route swaps, theme (light/dark), locale (en / ur-PK RTL) and density
  (32/40px, RTL +4px) toggles.
- Ledger Ink OKLCH tokens, Plex Sans/Mono + Noto Sans Arabic self-hosted.
- Journal screen: React Aria DatePicker and account ComboBox, two-column
  debit/credit over signed bigint storage, live proof bar with separate
  balanced / valid / draft / local wording.
- Motion playground: proof settle trace, posting stamp with honest
  Draft → Queued (not posted) → Posted states, palette rail glide,
  drawer from the overlay ladder. Reduced motion respected.
- Money core ([src/core/money.ts](../src/core/money.ts), zero React imports): exact expression
  parser (`120*1.1`), ISO exponents JPY 0 / PKR·USD·EUR 2 / KWD 3 / CLF 4,
  Urdu and Arabic-Indic digit normalisation, excess precision flagged and
  never rounded, exact beyond 2^53 minor units.

## Measured

- Tests: 12 passed (Vitest), including two fast-check properties
  (format/parse round-trip across currencies; journal + reversal conserves).
- Import guards: clean (no full `motion` import, no `Number()` on money,
  core stays React-free).
- Bundle: JS 671 kB raw / 211 kB gzip, CSS 7.4 kB gzip. Under the 350 kB
  gzip shell target. Honest note: Motion 15's dynamic `domAnimation` import
  does not split into its own chunk with this import shape (Vite reports
  INEFFECTIVE_DYNAMIC_IMPORT), so the async-animation budget is not yet
  proven — revisit in Phase 1 before claiming it.
- Screenshots checked at 1280×720: journal light, journal ur-PK RTL
  (`dir=rtl`, `lang=ur-PK`, DatePicker shows dd/mm/yyyy, money bidi-isolated
  and readable), motion playground dark.

## Known gaps for Phase 1

- Account names with codes flip visually in RTL ("Rent 5000"); codes need
  bidi isolation in the grid.
- Grid is a Phase 0 preview, not the roving-focus keyboard grid yet.
- No persistence, paste, autocomplete ranking, tax lines or posting engine.
- DeveloperWeek 25 Jan–11 Feb 2027: eligibility/originality disclosure for
  pre-existing work still needs checking before any entry. Nothing submitted.
