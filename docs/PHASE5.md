# Phase 5 exit proof — hardening/demo, 23 Dec 2026

- Accessibility: axe-core WCAG 2 A/AA on journal light, journal dark
  RTL and playground: 0 violations. Fixes it forced: columnheader and
  gridcell roles, on-accent token for dark-mode button text, darker
  proof/warning colours.
- CSP meta (script-src self, object-src none) and no-referrer; the a11y
  test had to bypass CSP to inject axe, proving the policy is live.
- Error boundary: a crash shows recovery, local data untouched.
- Bundle budget script: JS about 187KB gzip against the 350KB shell
  budget from the build plan.
- CI on GitHub Actions: unit tests, import guard, build, bundle,
  keyboard contract and a11y on the runner's Chrome.
- Ranking timing test made load-proof (median of 7) after a flake
  under parallel load in Phase 4; budget unchanged at 50ms.
- README rewritten as the demo front door with honest limits.

Measured: 37 unit tests, 31 browser checks, a11y clean, bundle ok.

Still open before any public demo: human 20-line timing gate, real
phone check, trademark/domain clearance, server/sync phase.
