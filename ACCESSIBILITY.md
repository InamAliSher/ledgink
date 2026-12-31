# Accessibility

Ledgink aims for WCAG 2.2 AA. Accounting software is used all day, often
by keyboard, so accessibility is a feature, not a polish step.

## What is supported today

- Full keyboard journal entry: one tab stop for the grid, arrows, Tab,
  Enter, Esc, F8 to the next error, `?` for shortcut help. Shortcuts bind
  to physical keys, so Urdu and Arabic keyboard layouts keep working.
- Screen reader labels on the grid, cells, proof bar and panels, with
  live announcements for posting, errors and saves.
- Automated axe WCAG 2 A/AA checks in CI on journal light, journal dark
  RTL and the motion playground. Zero violations is the bar.
- Light and dark themes following the system, with a manual override.
- Reduced motion respected: System, Reduced or Full, default System.
- RTL layout for Urdu, Nastaliq headings, Western digits, money isolated
  left-to-right so amounts never scramble.
- 48px touch targets and card-per-line journal on small screens.
- Privacy blur for shoulder-surfing, density toggle for row height.

## Supported environments

Current Chrome, Edge, Firefox and Safari on desktop and mobile. The app
is local-first and works offline as a PWA after first load.

## Known limits, stated plainly

- Urdu strings cover the shell, journal, banking, documents, home,
  reports and settings surfaces. Some deeper panel strings are still
  English while native review runs. See
  [docs/URDU-GLOSSARY.md](docs/URDU-GLOSSARY.md).
- No real-phone or screen-reader pass by a native user yet. Emulator and
  automated checks are not a substitute, and we do not claim they are.
- The motion playground is a design surface, not a product screen.

## Report a barrier

Open an issue with the screen, your browser and assistive tech, and what
you expected. Accessibility barriers are treated as bugs, not requests.
