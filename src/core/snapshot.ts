// SPDX-License-Identifier: Apache-2.0
export interface Snapshot { at: number; json: string }
/** Pre-parse cap aligned with the backup bundle cap plus wrapper. */
export const MAX_SNAPSHOT_RAW_CHARS = 52_000_000;
export const MAX_SNAPSHOT_JSON_CHARS = 50_000_000;

export function parseSnapshot(raw: string | null): Snapshot | null {
  if (!raw || raw.length > MAX_SNAPSHOT_RAW_CHARS) return null;
  try {
    const value = JSON.parse(raw) as Partial<Snapshot>;
    if (typeof value.at !== "number" || !Number.isFinite(value.at) || value.at < 0 || value.at > 8.64e15) return null;
    if (typeof value.json !== "string" || !value.json || value.json.length > MAX_SNAPSHOT_JSON_CHARS) return null;
    return { at: value.at, json: value.json };
  } catch { return null; }
}

export function shouldSnapshot(raw: string | null, now: number): boolean {
  const snapshot = parseSnapshot(raw);
  if (!snapshot) return true;
  if (!Number.isFinite(now)) return false;
  // Clock skew: a snapshot stamped far in the future (clock moved back, or
  // a corrupt timestamp) must not suppress hourly snapshots until that
  // future time passes. A small forward skew keeps the existing snapshot.
  return now - snapshot.at > 3_600_000 || snapshot.at - now > 3_600_000;
}
