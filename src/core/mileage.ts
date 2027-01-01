// SPDX-License-Identifier: Apache-2.0
import { roleAccountLabel, type Account } from "./accounts";
import type { JournalLine } from "./journal";
export function mileageAmountMinor(km: string, rateMinorPerKm: bigint): bigint {
  const [whole, frac = ""] = km.split(".");
  const scaled = BigInt(whole || "0") * 100n + BigInt((frac + "00").slice(0, 2));
  if (scaled <= 0n || rateMinorPerKm <= 0n) throw new Error("Mileage needs positive km and rate");
  return (scaled * rateMinorPerKm + 50n) / 100n;
}
export function mileageLines(employee: string, trip: string, km: string, amountMinor: bigint, makeId: () => string, accounts?: readonly Account[]): JournalLine[] {
  return [
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /travel|mileage/i.test(a.name)), "expense", "5700 Travel and mileage"),
      description: `Mileage ${employee}: ${trip} ${km} km`, amountMinor },
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /reimbursement/i.test(a.name)), "liability", "2150 Employee reimbursements"),
      description: `Mileage owed to ${employee}`, amountMinor: -amountMinor },
  ];
}
