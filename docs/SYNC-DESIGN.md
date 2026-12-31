# Local-first storage and sync design

## Today (honest state)
- Single device. Draft, posted entries, attachments, lock date and
  settings persist in localStorage as one versioned JSON bundle.
- The same bundle is the export/import backup. Import replaces.
- Limits: localStorage is roughly 5MB per origin in most browsers.
  Attachments are capped at 1.5MB each for this reason. Clearing site
  data deletes the books; the export reminder exists because of this.

## Next storage step (no server needed)
1. Move the bundle to IndexedDB (hundreds of MB, structured records):
   entries, lines, attachments as separate stores, attachments as Blobs
   instead of base64 data URLs (33% smaller, no JSON bloat).
2. Keep localStorage only for tiny settings. Migrate once, verify hash
   chain after migration, keep the old bundle until verified.
3. Export stays one JSON file; attachments export as a zip later.

## Sync design (when Inam approves a server)
- Append-only entries make sync tractable: posted entries are immutable
  and hash-chained, so devices exchange entry logs, never edit conflicts.
- Each device keeps its own chain segment; merge = union by entry id,
  ordered by journal date then posted time, chain re-verified per device
  segment with a merge checkpoint entry linking segment heads.
- Drafts are single-writer per device; last-writer-wins per draft id is
  acceptable and stated in UI, never applied to posted entries.
- Transport options at $0: user-owned file sync (export to their Drive),
  or a tiny self-hosted Docker SQLite server per the packaging verdict.
  No Ledgink-operated cloud, no account, no telemetry by default.
- End-to-end encryption before any relay: bundle encrypted with a user
  passphrase (WebCrypto AES-GCM, PBKDF2), relay sees ciphertext only.

## Decisions for Inam
- IndexedDB migration before or after public demo?
- File-sync only, self-hosted server, or both?
- Passphrase-encrypted backup export now (local only) or with sync?

## Decision implemented, 24 December 2026: both, file first

Encrypted file-sync export/import (AES-GCM, PBKDF2 310k) is the
default path. Self-hosted Hono relay is optional and stores
encrypted envelopes only, no plaintext, no passphrase. Merge is
union by command id; same-id different payload is a flagged
conflict, never a silent winner. Two-device simulation tests in
src/core/sync.test.ts.

## Relay CSP decision, 31 December 2026

Measured: shipped CSP was `connect-src 'self'`, so the advertised
cross-origin self-host relay (user-entered https server) was blocked
by the browser; only same-origin push/pull could work. Decision:
`connect-src 'self' https:` in Pages headers and the index meta CSP.
Trade-off accepted: an XSS bug could exfiltrate over https, but there
are no XSS sinks, script-src stays self-only, and relay payloads are
ciphertext with the passphrase never sent. Revisit trigger: any XSS
sink or third-party script, or a relay allowlist setting shipping —
then narrow connect-src back.
