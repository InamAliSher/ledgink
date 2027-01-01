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

const totalMonths = (asset: FixedAsset) => Math.max(1, Math.round(asset.lifeYears * 12));
const salvage = (asset: FixedAsset) => asset.salvageMinor ?? 0n;
const depreciable = (asset: FixedAsset) => asset.costMinor > salvage(asset)
  ? asset.costMinor - salvage(asset) : 0n;
export function monthlyDepreciation(asset: FixedAsset): bigint {
  return depreciable(asset) / BigInt(totalMonths(asset));
}

export function bookValue(asset: FixedAsset): bigint {
  const monthsDone = Math.min(asset.monthsDepreciated, totalMonths(asset));
  const accumulated = monthsDone >= totalMonths(asset)
    ? depreciable(asset)
    : monthlyDepreciation(asset) * BigInt(monthsDone);
  const value = asset.costMinor - accumulated;
  return value > salvage(asset) ? value : salvage(asset);
}

export function depreciationLines(asset: FixedAsset, newId: () => string, accounts?: readonly Account[]): JournalLine[] {
  const remaining = bookValue(asset) - salvage(asset);
  if (remaining <= 0n) throw new Error("Asset is fully depreciated");
  const lastMonth = asset.monthsDepreciated >= totalMonths(asset) - 1;
  const amount = lastMonth ? remaining : monthlyDepreciation(asset);
  const capped = amount > remaining ? remaining : amount;
  return [
    { id: newId(), account: roleAccountLabel(accounts?.filter((a) => /^depreciation/i.test(a.name)), "expense", "5500 Depreciation"), description: `Depreciation ${asset.name}`, amountMinor: capped },
    { id: newId(), account: roleAccountLabel(accounts?.filter((a) => /accumulated depreciation/i.test(a.name)), "fixed_asset", "1510 Accumulated depreciation"), description: `Depreciation ${asset.name}`, amountMinor: -capped },
  ];
}

export function acquisitionLines(name: string, costMinor: bigint, paidFrom: string, makeId: () => string, accounts?: readonly Account[]): JournalLine[] {
  return [
    { id: makeId(), account: roleAccountLabel(accounts?.filter((a) => /fixed assets/i.test(a.name)), "fixed_asset", "1500 Fixed assets"), description: `Asset acquired ${name}`, amountMinor: costMinor },
    { id: makeId(), account: paidFrom, description: `Asset acquired ${name}`, amountMinor: -costMinor },
  ];
}
