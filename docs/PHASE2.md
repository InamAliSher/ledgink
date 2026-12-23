# Phase 2 exit proof — proof/posting states, 23 Dec 2026

## What exists

- Honest states: Draft -> Queued (local outbox, labelled not posted yet)
  -> Posted (local ledger). No server exists and the UI says local only.
- Posting rules in core: at least two real lines, every account present,
  balanced, non-zero total. Refusals name the problem.
- Append-only: posted entries frozen, grid read-only, corrections post as
  reversal entries linked by reversesSeq. Reversal cancels balances.
- Hash chain: SHA-256 over canonical entry (stable keys, bigint as
  string) plus previous hash. Verify button walks the chain; tampering
  breaks at the edited seq (unit-proven).
- Idempotency key per draft: double-clicks and retries post once.
- Entry history with seq, total, hash prefix, Reverse per entry.
- Proof bar keeps balanced / valid / status as separate facts.

## Measured

- Unit: 28 tests green (ledger 6 new: posting, refusals, idempotency,
  chain + tamper, reversal balances, blank-line drop).
- Keyboard/browser contract: 25 checks, 5 consecutive clean runs,
  including queued honesty, posted read-only typing blocked, reversal
  posting, chain verification. The runs caught a real focus race
  (nav effect stealing focus from the mounting edit input, dropping the
  first typed character); fixed with synchronous mode/edit refs and a
  blur guard, plus Ctrl+A before input mount.
- Build green, JS about 190KB gzip. Screenshot: posted reversal with
  stamp, entry history, chain verified.

## Still open

- Persistence (entries die on reload): Phase 4 local store.
- Period lock, backdating rules, attachments: later phases.
- Human 20-line timing gate still needs Inam.
