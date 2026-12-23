# Phase 4 exit proof — autosave/dark/RTL/mobile, 23 Dec 2026

- Autosave: draft, posted entries, accounts, recents, country pack and
  status persist to local storage (versioned JSON, bigint as string),
  debounced 300ms, with a Saved locally time indicator.
- Queued restores as draft, never as posted. Corrupt or newer-version
  data returns null and the seed loads; nothing throws.
- Export backup downloads the same bundle; Import restores it and
  refuses non-Ledgink files by name.
- Dark and ur-PK RTL re-proven at 390px: sidebar becomes a top bar,
  grid scrolls inside its card, no page-level horizontal overflow.

Measured: 37 unit tests green (storage 2 new, incl bigint beyond 2^53
round-trip), 31 browser checks green (reload persistence, saved
indicator, mobile dark RTL), build green JS about 192KB gzip,
mobile screenshot checked.

Still open: SQLite/Docker store and sync are the server phase; local
storage is the honest single-device store for now. Real-phone check
still needs Inam's handset.
