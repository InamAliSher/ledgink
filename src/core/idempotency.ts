// SPDX-License-Identifier: Apache-2.0

import { sha256Hex } from "./ledger";

/** Bounded idempotency keys: a fixed prefix plus a 128-bit SHA-256
 *  fingerprint of the identifying parts, so a key never grows with the
 *  number or length of employees/documents it covers. The legacy
 *  builders reproduce the pre-fingerprint keys exactly, so entries
 *  posted before this change are still recognised as duplicates. */
export async function fingerprintKey(prefix: string, parts: readonly string[]): Promise<string> {
  const digest = await sha256Hex(JSON.stringify(parts));
  return `${prefix}-${digest.slice(0, 32)}`;
}

export const fxRevaluationKey = (rate: string, date: string, docIds: readonly string[]) =>
  fingerprintKey("fx-reval", [rate, date, ...docIds]);
export const legacyFxRevaluationKey = (rate: string, date: string, docIds: readonly string[]) =>
  `fx-reval-${rate}-${date}-${docIds.join("-")}`;

export const payrollKey = (period: string, employees: readonly string[]) =>
  fingerprintKey("payroll", [period, ...employees]);
export const legacyPayrollKey = (period: string, employees: readonly string[]) =>
  `payroll-${period}-${employees.join("-")}`;

/** First entry posted under either the current or the legacy key. */
export function findIdempotentEntry<T extends { idempotencyKey: string }>(
  entries: readonly T[], key: string, legacyKey: string,
): T | undefined {
  return entries.find((e) => e.idempotencyKey === key || e.idempotencyKey === legacyKey);
}
