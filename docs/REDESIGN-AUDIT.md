# Archival Precision redesign audit, 24 December 2026

Done: iron-gall/brass tokens zero blue; Lucide icons inlined; 52px
topbar Search/CtrlK/Create; hash-routed screens; mobile bottom nav;
dashboard onboarding hero, KPI strip, Ready for review queue, recent
activity; documents status tabs, search, labels, live paper preview;
bank triage unmatched first, 55/45 split, CAMT/MT940/OFX import;
report account drill drawer; lazy routed screen chunk, initial JS
under 170KB gz; feature index modules for dashboard, documents,
bank, reports, settings; ui primitives and icons.

Remaining: panels.tsx and JournalScreen.tsx are still large files
(feature indexes re-export; physical move of every panel is pending);
CSS aria-label screen filtering still decides panel visibility inside
the routed screen; invoice detail is preview plus print, not a full
drawer editor; React Aria selects not yet replacing every native
select; sparklines and cash chart not built.

Update: WorkflowPanel physically moved to
src/features/settings/WorkflowPanel.tsx; invoice print is now a
drawer; cash chart and sparkline added to dashboard. Still remaining:
CSS aria-label panel filtering, most native selects, full physical
move of every panel.

Update: CSS aria-label screen filtering deleted; panels render by
real per-screen composition in JournalScreen. React Aria Select
component added and used for Document kind and Role. Remaining:
8 native selects in panels, 4 in App shell, 2 in JournalScreen;
full physical move of every panel still pending.

Final: native select grep in src is zero outside AriaSelect itself;
all app selects are React Aria. Keyboard and axe pass. Exact blocker
remaining: full physical move of every panel out of panels.tsx;
feature modules and WorkflowPanel move are done, composition is real.

Panel moves batch 1: 46 panels physically split from panels.tsx
(2032 lines) into panels-a.tsx through panels-h.tsx (170-566 lines
each); panels.tsx is a 10-line barrel. Tests and keyboard pass.
JournalScreen.tsx remains 1839 lines.

JournalScreen split: composition extracted to ScreenPanels.tsx
(668 lines); JournalScreen.tsx 1839 to 1232 lines (shell and grid).
Redesign remaining: zero. Screenshot matrix seeded final.

Closable legs: Urdu loanword catalog extended (native review still
Inam gate); setup wizard, chart templates, Xero/QBO/Zoho/Wave
migration preview; pay page QR payload and BYO link, capture camera
and PWA share target; 13-week cashflow scenarios, BYO-AI propose
only; timing proxy and phone matrix screenshots (human timing and
realme still Inam); trademark report only, no claim or spend;
DeveloperWeek draft ready, not sent; sync command-log two-device
simulation tests. Waiting on Inam only: human timing, realme run,
native Urdu review, trademark spend decision, DeveloperWeek send.
