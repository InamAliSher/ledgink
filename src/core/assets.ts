// SPDX-License-Identifier: Apache-2.0
// Fixed assets: straight-line depreciation, posted as real journals.
import type { JournalLine } from "./journal";
import { roleAccountLabel, type Account } from "./accounts";

export interface FixedAsset {
  id: string;
  name: string;
  costMinor: bigint;
  lifeYears: number;
  monthsDepreciated: number;
  salvageMinor?: bigint | undefined;
  acquiredOn?: string | undefined;
}

const totalMonths = (asset: FixedAsset) =>
  Number.isFinite(asset.lifeYears) && asset.lifeYears > 0
    ? Math.max(1, Math.round(asset.lifeYears * 12)) : 1;
const salvage = (asset: FixedAsset) => {
  const raw = asset.salvageMinor ?? 0n;
  if (raw < 0n) return 0n;
  return raw > asset.costMinor ? asset.costMinor : raw;
};
const depreciable = (asset: FixedAsset) => asset.costMinor > salvage(asset)
  ? asset.costMinor - salvage(asset) : 0n;
const monthsDone = (asset: FixedAsset) =>
  Number.isInteger(asset.monthsDepreciated) && asset.monthsDepreciated > 0
    ? Math.min(asset.monthsDepreciated, totalMonths(asset)) : 0;
/** Exact remainder spreading: cumulative depreciation after m
 *  months is floor(depreciable * m / total) with the remainder
 *  minor units landing one each in the earliest months, so every
 *  month before salvage is reached posts at least one minor unit
 *  (a small asset never posts a zero month) and the schedule sums
 *  to exactly cost - salvage. */
function cumulative(asset: FixedAsset, months: number): bigint {
  const total = totalMonths(asset);
  const m = Math.max(0, Math.min(months, total));
  const dep = depreciable(asset);
  const base = dep / BigInt(total);
  const remainder = dep % BigInt(total);
  const extra = BigInt(m) < remainder ? BigInt(m) : remainder;
  return base * BigInt(m) + extra;
}
export function monthlyDepreciation(asset: FixedAsset): bigint {
  const done = monthsDone(asset);
  if (done >= totalMonths(asset)) return 0n;
  return cumulative(asset, done + 1) - cumulative(asset, done);
}

export function bookValue(asset: FixedAsset): bigint {
  const value = asset.costMinor - cumulative(asset, monthsDone(asset));
  return value > salvage(asset) ? value : salvage(asset);
}

function validateAsset(asset: FixedAsset): void {
  if (!asset.name.trim() || asset.costMinor <= 0n
    || !Number.isFinite(asset.lifeYears) || asset.lifeYears <= 0
    || !Number.isInteger(asset.monthsDepreciated) || asset.monthsDepreciated < 0
    || (asset.salvageMinor !== undefined
      && (asset.salvageMinor < 0n || asset.salvageMinor >= asset.costMinor))) {
    throw new Error("Asset needs name, positive cost, life in years and salvage below cost");
  }
}
export function depreciationLines(asset: FixedAsset, newId: () => string, accounts?: readonly Account[]): JournalLine[] {
  validateAsset(asset);
  const remaining = bookValue(asset) - salvage(asset);
  if (remaining <= 0n) throw new Error("Asset is fully depreciated");
  const amount = monthlyDepreciation(asset);
  const capped = amount > remaining ? remaining : amount;
  if (capped <= 0n) throw new Error("Asset is fully depreciated");
  return [
    { id: newId(), account: roleAccountLabel(accounts?.filter((a) => /^depreciation/i.test(a.name)), "expense", "5500 Depreciation"), description: `Depreciation ${asset.name}`, amountMinor: capped },
    { id: newId(), account: roleAccountLabel(accounts?.filter((a) => /accumulated depreciation/i.test(a.name)), "fixed_asset", "1510 Accumulated depreciation"), description: `Depreciation ${asset.name}`, amountMinor: -capped },
  ];
}

export function acquisitionLines(name: string, costMinor: bigint, paidFrom: string, makeId: () => string, accounts?: readonly Account[]): JournalLine[] {
  if (!name.trim() || costMinor <= 0n || !paidFrom.trim()) {
    throw new Error("Asset needs name, positive cost, life in years and salvage below cost");
  }
  return [
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /fixed assets/i.test(a.name)), "fixed_asset", "1500 Fixed assets"), description: `Asset acquired ${name}`, amountMinor: costMinor },
    { id: makeId(), account: paidFrom, description: `Asset acquired ${name}`, amountMinor: -costMinor },
  ];
}
