// SPDX-License-Identifier: Apache-2.0
export function Skeleton({ label = "Loading…" }: { label?: string }) {
  return <p role="status" className="animate-pulse text-sm text-ink-muted">{label}</p>;
}
