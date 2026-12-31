# PWA service worker: hand-written vs Workbox — decision

Date: 31 Dec 2026. Decision: **keep the hand-written service worker**
([public/sw.js](../public/sw.js)); do not add Workbox. $0 either way
(Workbox is MIT), so the decision is size, dependency surface and fit,
not licence or cost.

## Measured evidence (31 Dec 2026)

| | Hand SW (current) | Workbox route |
|---|---|---|
| Runtime code shipped | `public/sw.js`: 35 lines, 1,347 bytes | `workbox-precaching` 7.4.1 unpacked 366,366 bytes + `workbox-window` 7.4.1 unpacked 582,896 bytes (npm registry `dist.unpackedSize`) |
| Build tooling | none; Vite copies `public/` as-is | `vite-plugin-pwa` 2.0.0 unpacked 241,827 bytes, peers `workbox-build`, `workbox-window`, `@vite-pwa/assets-generator` |
| Dependencies added | 0 | at least 3 packages plus their transitive tree; third-party notices grow |
| Strategy needed | network-first navigation, cache-first same-origin GET, versioned cache cleanup | same three behaviours; Workbox precache manifest is the only extra |
| Precache | shell only (`./`, `index.html`, manifest); hashed assets cached at runtime on first load | build-time precache manifest of hashed assets |

## Why hand wins here

- The app is local-first: books live in IndexedDB/localStorage, not the
  cache. The SW only needs to keep the shell loadable offline, which
  the current 35 lines already do, with network-first navigation so a
  stale shell can never blank the app.
- Workbox's real win, a precache manifest, matters when first-load
  offline completeness is critical. Here first load is online by
  definition (demo link, install prompt), and runtime caching covers
  every hashed asset after that.
- Fewer dependencies is a standing Ledgink value: smaller notices
  file, smaller audit surface, no build-plugin coupling to Vite majors.

## Revisit trigger

Reopen this decision if any of these become true: offline-first-load
becomes a requirement, background sync / push notifications are added,
or the hand SW grows past roughly 150 lines of cache logic. Until
then the guard test in [src/core/pwa.test.ts](../src/core/pwa.test.ts) asserts no Workbox
dependency sneaks in and the SW stays within its size budget.
