# User testing script

Create invoice, post journal, import bank line, run trial balance,
switch Urdu RTL, export backup. Feedback form is local only.
Sample companies AU, PK and GB are synthetic.

## 20-line keyboard timing (issue #2, closed 31 December 2026)

The maintainer closed this gate completely on 31 December 2026 and waived
the human timing run. No human timing was done and none is claimed.

Automated proxy instead, reproducible with
`npm run build && npm run test:keyboard20`
([tests/keyboard-20line-proxy.mjs](../tests/keyboard-20line-proxy.mjs)):
Playwright, keyboard only, no mouse, no paste, typing at 30ms per
character. Each run tabs from page load into the journal grid (35
tabs), types a balanced 20-line entry (10 debit expense lines, 10
matching bank credits, total 68,750.00), checks the proof bar, and
posts with Ctrl+Enter.

Results, 31 December 2026: run 1 36.0s, run 2 30.9s, run 3 30.7s
(average 32.5s), balanced and posted in all 3 runs, every account
present. Against the old thresholds (pass 180s, stretch 90s) the
proxy is well inside both, but it measures the keystroke path only:
a script does not read, think, or correct mistakes like a bookkeeper,
so this is not evidence a human would match these times.

The proxy also found and fixed two real keyboard bugs: Alt+Enter
added a line without committing the amount being edited, and focus
lost to the page body when a new row mounted could drop rapid typing
out of the grid.
