# Phase 1 exit proof — journal grid core, 23 Dec 2026

Built ahead of the 29 Dec plan slot at Inam's go-ahead.

## What exists

- Custom roving-focus grid: one tab stop, NAV/EDIT modes, mount-on-edit
  cells, bracket focus ring, aria grid/rowindex/labels, live announcements.
- Keyboard: arrows (RTL logical), Tab advance, type-to-edit, Enter commit
  down, Esc cancel, Delete clear, Home/End, Alt+B explicit balance,
  Alt+D duplicate, Alt+C create account, Alt+Enter add line, F8 next
  error, Ctrl+Z/Y undo/redo, ? shortcut help. Shortcuts bind on
  event.code; IME composition guard first.
- Reducer commands with undo history (cap 100), untouched lines keep
  references, UUIDv7 line ids.
- Account suggestions: exact code > prefix > name > fuzzy, recent
  tie-break, Enter never silently picks the first result, cached index
  over a 10,000-account fixture inside the 50ms budget.
- Money cells: two-column over signed bigint, negative flips side,
  expressions exact, excess precision flagged in place + error summary.
- 20-line balanced fixture loadable for the timing gate.

## Measured

- Unit: 22 tests green (money 12, journal/accounts/id 10) incl fast-check
  fillDifference conservation property.
- Keyboard contract: 19 checks in headless Chrome (focus after every key,
  expression commit, Alt+B/D, undo, suggestions, excess precision, help,
  20-line traversal, RTL arrow), passed 3 consecutive runs. Rapid typing
  found and fixed two focus races: synchronous + post-render focus, and
  keys typed before the edit input mounts are never dropped.
- Bundle: JS about 188KB gzip (Phase 0 combobox removed).
- Screenshots: 20-line grid balanced, ur-PK RTL grid.

## Still open

- Human 20-line timing gate (90s target) needs Inam / a bookkeeper.
- Paste, tax lines, posting/reversal, persistence: Phases 2-4.
- Account code sits at the RTL start edge; Urdu name order to confirm
  with a native reader on a real phone.
