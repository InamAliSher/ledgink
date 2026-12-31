# Resource use — Phase 0

Instruction: actually use the fetched repos/guides/skills inventory
(1,670 items), and report which resource changed which visible thing.
Installed alone does not count as used.

| Resource (inventory) | Used how | Visible change |
|---|---|---|
| vite (#1602, adopt) + @vitejs/plugin-react (#35) | Build/dev server | App boots, production bundle measured |
| tailwindcss (#1470, adopt) + @tailwindcss/vite (#28) | Tailwind v4 `@theme inline` | Ledger Ink semantic colours in every component |
| OKLCH colour (#1034) | Two-tier OKLCH tokens, warm paper, one accent | Light/dark screenshots, hairlines over shadows |
| motion (#960, adopt) | `m` + `LazyMotion strict`, house springs | Proof trace sweep, palette rail glide, posting stamp, drawer |
| 21st.dev / shadcn/ui (#13) on React Aria base (verdict) | React Aria DatePicker + ComboBox primitives, restyled | Journal date field and account picker with real keyboard/ARIA behaviour |
| Fontsource (#530, adopt) + IBM Plex Sans/Mono (#720) | Self-hosted Plex, tabular figures | Money columns align; no webfont request to a third party |
| Noto Sans Arabic (design verdict) | Arabic fallback in font stack | Urdu account name renders in the picker |
| vitest (Banao stack) | Money core test runner | 12 tests green |
| fast-check / property-based-testing skill | Round-trip + reversal-conservation properties | Parser proven over generated amounts, not just examples |
| playwright-verification skill (adapted: headless Chrome screenshots) | Journal light, ur-PK RTL, dark playground captures | RTL mirroring and dark tokens verified visually |
| humanizer skill | README and UI copy | Plain wording, honest Draft/Queued/Posted labels |
| Ledgink verdicts (language/design/ledger/journal/ui/build-plan) | Every settled decision above | Signed bigint, proof bar, separate state axes |

Not used yet, on purpose: TanStack Table/Virtual (Phase 4 read-only list),
Hono/Drizzle/Better Auth (server phase), OPFS/SQLite (Phase 4 persistence),
GSAP/Aceternity/Magic kits (refuse list), number-flow for money (RTL blocker).

## Phase 1 additions

| Resource | Used how | Visible change |
|---|---|---|
| actual (actualbudget/actual, #45 reference) + Tally (#1471) | Keyboard-first entry patterns: type-to-edit, Alt+B balance, Alt+D duplicate, Alt+C create | Whole journal entered without mouse |
| Playwright (#1145/#1147) via playwright-core | Keyboard contract script in headless Chrome | 19 focus/commit checks, run 3x green |
| fast-check property skill | fillDifference always balances, generated journals | Alt+B proven, not sampled |
| APG grid pattern (journal verdict) | Roving tabindex, NAV/EDIT modes, aria-rowindex | Screen reader position, one tab stop for grid |
| TanStack Table (#1475) | Deliberately not used in editable grid (verdict) | Custom grid; TanStack reserved for read-only lists |

## Phase 2 additions

| Resource | Used how | Visible change |
|---|---|---|
| beancount (#146) + hledger (#697) reference | Append-only journal, correction by reversal, never edit posted | Posted entry read-only, Reverse creates linked draft |
| medici (#908) reference | Double-entry posting rules: balanced, at least two lines, non-zero | Post refuses with named problems |
| python-accounting hash-chain work (Inam's PRs) | SHA-256 canonical hash + prev-hash link, verify walks chain | Entry list shows hashes, Verify hash chain button |
| Motion stamp token (Phase 0 playground) | Queued then Posted stamp over the grid | Honest state change you can see, reduced-motion safe |

## Phase 3 additions

| Resource | Used how | Visible change |
|---|---|---|
| PapaParse (#1097) reference, exceljs (#489) | TSV/CSV paste shape from spreadsheets, quoted cells, parenthesised negatives | Paste preview dialog, per-cell errors, nothing applies silently |
| Tax dig verdict (EN 16931 / AU half-up) | Half-up at group level, pack carries mode, zero/exempt/out-of-scope distinct, inclusive back-calc, IN parallel CGST+SGST, GB reverse-charge pair | Tax column, country pack selector AU/PK/GB/IN, Alt+T tax lines |
| Odoo localisation contents (tax verdict) | Pack structure: codes, components, semantic tax account | Packs are data in [src/core/tax.ts](../src/core/tax.ts), zero country branches |

## Phase 4 additions

| Resource | Used how | Visible change |
|---|---|---|
| Local-first verdict (Actual, #45) | Autosave to local storage, debounced, versioned bundle | Saved locally indicator, posted entries survive reload |
| EN 16931 export-bundle principle (ledger verdict) | Same bundle is export/import backup JSON | Export backup / Import buttons, corrupt files refused |
| Tailwind v4 responsive + logical properties | Sidebar becomes top bar, grid scrolls inside its card | 390px dark RTL screenshot, no page overflow |

## Phase 5 additions

| Resource | Used how | Visible change |
|---|---|---|
| axe-core (Deque) | WCAG 2 A/AA audit on journal light, dark RTL, playground | Grid ARIA children fixed, on-accent token, proof colours darkened; 0 violations |
| GitHub Actions | CI on every push: tests, import guard, build, bundle budget, keyboard + a11y on runner Chrome | Red build cannot hide |
| CSP practice | script-src self, no inline, referrer none | Axe injection blocked by CSP in test, proving it live |

Modern shell redesign, 24 December 2026: impeccable in-app restraint
shaped grouped navigation and screen focus; emil-design-eng
micro-interactions shaped nav hover, press and screen entrance;
claude-design-references shaped ink sidebar depth; taste-skill
restraint kept marketing effects out of product UI; shadcn React Aria
patterns kept controls accessible; Motion stayed in the lazy
playground while CSS carries shell animation under the bundle budget.

Next legs resource use: Hono and Node SQLite for server, inventory
FIFO and payroll starters from accounting digs, UBL validator from
Peppol dig, virtual window from performance dig.


## 27 December master programme

| Resource | Used how | Visible change |
|---|---|---|
| clean-code + debugging-pro skills | Removed duplicated restore setters; typed ScreenPanels context | Backup/IndexedDB restore now applies budgets, projects, role, bank rules and recurring invoices; project tagging crash fixed |
| testing-pro + Playwright verification | Seeded screen assertions, 360px overflow, light/dark screenshots | Dashboard, bank, reports and tax prove non-zero demo values; design captures are hash-distinct |
| impeccable + taste-skill + modern-web-guidance | Separate light/dark sidebar, brass, demo and card-shadow tokens; colour-scheme per theme | Light is warm paper, dark is deep ink, controls match the active theme |
| security-audit + OWASP guidance | Server auth, owner scope, append-only entries, hashed session tokens, login rate limit | Earlier roast security gaps closed and covered by server checks |
| humanizer | README, audit and UI wording | Plain labels, no filing or sync claims beyond what is built |
| accounting workflow digs | Bank cash coding, reconciliation summary, period close checklist and lock | Unmatched bank lines code and post in place; reports lock the period |
| exact-money practice | Bigint parsing in loans, super, UBL, SAF-T, document preview | No float money in those paths; beyond-float totals render exact |
| accessibility practice | Palette arrow keys, viewer read-only grid, plain labels | Keyboard selection visible; viewer cannot edit journal |

## 31 December final sweep

| Resource | Used how | Visible change |
|---|---|---|
| ledgink-autoloop skill | Finite coordinator batches, one writer, Board leg reports | Batches completed back to back instead of stopping after one leg |
| harness2 pattern | Baseline vs variant scored by tests, CI and live demo | Winning splits and Urdu surfaces persisted with evidence |
| knip (knip-unused-code skill) | Dead-export sweep | Zero unused exports after cleanup; panels barrel kept as type source |
| tesseract.js | Real recognize path on generated receipts, PSM 6 | Vendor/date/total 8/8 synthetic, parser hardened |
| security-audit + code-reviewer + impeccable + playwright-verification | Audit rerun dark/light, a11y, screens, keyboard | Owner-scoped documents, focus traps, 48px targets, axe clean |
| humanizer | README, docs and Wiki wording | Plain counts, honest human-gate list |

Not used, with reason: external autoloop/Ralph repos and harness2
code (paid CLI agents, $0 rule, pattern only); Workbox (measured
heavier than the hand service worker, see
[PWA-WORKBOX-DECISION.md](PWA-WORKBOX-DECISION.md)); TanStack
Table/Virtual in the editable grid (journal verdict); max-dig
inventory repos beyond the settled verdicts (no new dig ordered).
Inventory checked 31 December 2026: 1,670 items in the all-chats
list, 84 custom skills installed, nothing dropped.
