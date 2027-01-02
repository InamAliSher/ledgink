# Receipt OCR proof (31 Dec 2026)

Synthetic receipts generated locally (PIL, thermal style) and read through
the real tesseract.js path with `tessedit_pageseg_mode: PSM.SINGLE_BLOCK`
(6), then parsed by `parseReceiptText`. Recorded OCR text is locked in as
regression tests in [src/core/receipt.test.ts](../src/core/receipt.test.ts).

| Case | Vendor | Date | Total |
|---|---|---|---|
| Clean PKR, GST + subtotal | exact | exact | exact |
| AUD, GST included, ABN line | exact | exact | exact |
| Rotated 4° | exact | exact | exact |
| Skewed (shear) | exact | exact | exact |
| Low contrast (grey 150) | exact | exact | exact |
| Urdu vendor line under English name | English name exact; Urdu line unread by `eng` model (garbage line, ignored) | exact | exact |
| Subtotal trap + cash/change after amount due | exact | exact | exact |
| ISO date, five-figure total | exact | exact | exact |

Accuracy: vendor 8/8, date 8/8, total 8/8 on synthetic images.

Parser hardening from this run: dotted dates (`28.12.2026`), integer
totals, `Rs 1,180/-` suffix, thousand-dot totals (`1.180.00`), and the
common `T0TAL` OCR confusion.

Honest limits: on-device OCR reads **English text only** (the shipped
tesseract model is `eng`); the receipt panel says so in every
interface language and invites pasting receipt text for other
languages, which the parser reads with total and vendor labels in
all ten interface languages. This closes the OCR **code path** only. A real paper
receipt photographed on a phone (glare, crumple, faded thermal print,
Urdu-only vendor) is still unproven and remains unproven alongside issue #3. OCR output is always shown for review and never posted
silently.
