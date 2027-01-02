# Roadmap

Now: local-first books, Hono SQLite server, demo at
<https://ledgink-app-demo.pages.dev/> auto-deploying from main.
497 unit tests, Urdu surfaces, reconciliation report, per-module
period locks, per-command sync merge review, tesseract receipt OCR (English text)
proven on synthetic receipts. Interface dictionaries (1,461 strings each for the eight on-demand
languages) cover the shell, navigation, demo banner, command
palette and catalog-routed panel strings in Urdu, Arabic, Hindi,
Indonesian, Malay, Spanish, French, German and Portuguese, loaded
on demand per language, in review and not yet native-reviewed. No source file chooses display text by an Urdu-or-English or RTL-or-English ternary, enforced by a guard test. Action-handler status announcements and core error messages resolve through the same catalog.

Next: real-phone run, native Urdu review and a real receipt photo
(issue #3), then the first release. The 20-line keyboard timing
check (issue #2) closed 31 December 2026 by maintainer decision:
automated keyboard-only proxy recorded in
[USER-TESTING.md](USER-TESTING.md).
Trademark and domain work is deprioritised (issue #4).

Later: first release when the maintainer judges it ready.
