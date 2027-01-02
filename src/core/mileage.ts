// SPDX-License-Identifier: Apache-2.0
import { roleAccountLabel, type Account } from "./accounts";
import { parseDecimalRational } from "./decimal";
import type { JournalLine } from "./journal";
export function mileageAmountMinor(km: string, rateMinorPerKm: bigint): bigint {
  const distance = parseDecimalRational(km);
  if (!distance || distance.num <= 0n || rateMinorPerKm <= 0n) {
    throw new Error("Mileage needs positive km and rate");
  }
  // Exact rational kilometres, rounded half-up once at the amount.
  return (distance.num * rateMinorPerKm * 2n + distance.den) / (distance.den * 2n);
}
export function mileageLines(employee: string, trip: string, km: string, amountMinor: bigint, makeId: () => string, accounts?: readonly Account[]): JournalLine[] {
  return [
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /travel|mileage/i.test(a.name)), "expense", "5700 Travel and mileage"),
      description: `Mileage ${employee}: ${trip} ${km} km`, amountMinor },
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /reimbursement/i.test(a.name)), "liability", "2150 Employee reimbursements"),
      description: `Mileage owed to ${employee}`, amountMinor: -amountMinor },
  ];
}
