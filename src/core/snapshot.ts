// SPDX-License-Identifier: Apache-2.0
export interface Snapshot { at: number; json: string }

export function parseSnapshot(raw: string | null): Snapshot | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Snapshot>;
    if (typeof value.at !== "number" || !Number.isFinite(value.at)) return null;
    if (typeof value.json !== "string" || !value.json) return null;
    return { at: value.at, json: value.json };
  } catch { return null; }
}

export function shouldSnapshot(raw: string | null, now: number): boolean {
  const snapshot = parseSnapshot(raw);
  return !snapshot || now - snapshot.at > 3_600_000;
}
