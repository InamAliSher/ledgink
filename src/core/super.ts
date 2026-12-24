// SPDX-License-Identifier: Apache-2.0
import type { JournalLine } from "./journal";
export function superGuarantee(qualifyingEarningsMinor: bigint, ratePercent = 12): bigint {
  if (qualifyingEarningsMinor < 0n || ratePercent < 0) throw new Error("Super needs non-negative earnings and rate");
  const scaled = BigInt(Math.round(ratePercent * 100));
  return (qualifyingEarningsMinor * scaled + 5000n) / 10000n;
}
export function superLines(employee: string, amountMinor: bigint, makeId: () => string): JournalLine[] {
  return [
    { id: makeId(), account: "5100 Salaries", description: `Super guarantee ${employee}`, amountMinor },
    { id: makeId(), account: "2250 Super payable", description: `Super payable ${employee}`, amountMinor: -amountMinor },
  ];
}
