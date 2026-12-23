# Phase 3 exit proof — paste/autocomplete/tax, 23 Dec 2026

- Paste TSV/CSV into the grid: header skipped, quoted commas, tax column
  optional, parenthesised negatives, preview dialog with per-cell errors,
  apply is one undoable command, nothing partial or silent.
- Tax column with country packs as data (AU, PK, GB, IN; versioned
  2026.1): exclusive and inclusive codes, zero/exempt/out-of-scope kept
  distinct, IN parallel CGST+SGST, GB reverse-charge self-cancelling
  pair, unknown codes refused by name.
- Alt+T / Add tax lines: group-level half-up rounding per the tax
  verdict, sign follows source lines, tax line description snapshots
  pack country and version.
- Account autocomplete unchanged from Phase 1 (ranking, recent, never
  silently first); tax codes validate against the selected pack.
- Hash canonical form now includes taxCode.

Measured: 35 unit tests green (tax/paste 7 new, incl group-vs-per-line
rounding proof), 28 browser checks green (paste preview/apply, Alt+T
18% line), build green JS about 192KB gzip.

Still open: withholding, compound tax, filing-box returns (pack data
shape carries components for them), paste column mapping UI.
