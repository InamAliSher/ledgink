// SPDX-License-Identifier: Apache-2.0
// Fixed assets: straight-line depreciation, posted as real journals.
import type { JournalLine } from "./journal";

export interface FixedAsset {
  id: string;
  name: string;
  costMinor: bigint;
  lifeYears: number;
  monthsDepreciated: number;
}

export function monthlyDepreciation(asset: FixedAsset): bigint {
  const months = BigInt(Math.max(1, Math.round(asset.lifeYears * 12)));
  return asset.costMinor / months;
}

export function bookValue(asset: FixedAsset): bigint {
  const accumulated = monthlyDepreciation(asset) * BigInt(asset.monthsDepreciated);
  const value = asset.costMinor - accumulated;
  return value > 0n ? value : 0n;
}

export function depreciationLines(asset: FixedAsset, newId: () => string): JournalLine[] {
  if (bookValue(asset) <= 0n) throw new Error("Asset is fully depreciated");
  const amount = monthlyDepreciation(asset);
  const capped = amount > bookValue(asset) ? bookValue(asset) : amount;
  return [
    { id: newId(), account: "5500 Depreciation", description: `Depreciation ${asset.name}`, amountMinor: capped },
    { id: newId(), account: "1510 Accumulated depreciation", description: `Depreciation ${asset.name}`, amountMinor: -capped },
  ];
}

export function acquisitionLines(name: string, costMinor: bigint, paidFrom: string, makeId: () => string): JournalLine[] {
  return [
    { id: makeId(), account: "1500 Fixed assets", description: `Asset acquired ${name}`, amountMinor: costMinor },
    { id: makeId(), account: paidFrom, description: `Asset acquired ${name}`, amountMinor: -costMinor },
  ];
}
