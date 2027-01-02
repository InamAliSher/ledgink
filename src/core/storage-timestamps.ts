// SPDX-License-Identifier: Apache-2.0
// Stored-timestamp validation, split from storage.ts for headroom.

/** Milliseconds for a stored ISO timestamp, or null when it is not a
 *  real calendar date/time. Lenient parsing alone rolls 2027-02-31 into
 *  March, which would let a corrupt timestamp look recent. */
export function storedTimestampMs(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:?\d{2})$/.exec(value);
  if (!m) return null;
  const [year, month, day, hour, minute, second] = m.slice(1, 7).map(Number);
  const d = new Date(Date.UTC(2000, month! - 1, day!, hour!, minute!, second || 0));
  d.setUTCFullYear(year!);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month! - 1 || d.getUTCDate() !== day
    || d.getUTCHours() !== hour || d.getUTCMinutes() !== minute || d.getUTCSeconds() !== (second || 0)) return null;
  const fraction = m[7] ? Number(m[7].padEnd(3, "0")) : 0;
  let ms = d.getTime() + fraction;
  if (m[8] !== "Z") {
    const offset = /^([+-])(\d{2}):?(\d{2})$/.exec(m[8]!);
    if (!offset || Number(offset[2]) > 23 || Number(offset[3]) > 59) return null;
    const sign = offset[1] === "+" ? 1 : -1;
    ms -= sign * (Number(offset[2]) * 60 + Number(offset[3])) * 60_000;
  }
  return Number.isFinite(ms) ? ms : null;
}

export type ExportReminderState = "never" | "stale" | "fresh";
/** A corrupt or far-future export timestamp must not suppress the
 *  backup reminder forever; a small clock skew still counts fresh. */
export function exportReminderState(lastExportAt: string, now = Date.now()): ExportReminderState {
  if (!lastExportAt) return "never";
  const at = storedTimestampMs(lastExportAt);
  if (at === null || !Number.isFinite(now)) return "never";
  if (at - now > 3_600_000) return "never";
  return now - at > 7 * 86_400_000 ? "stale" : "fresh";
}

