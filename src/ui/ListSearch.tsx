// SPDX-License-Identifier: Apache-2.0
import { makeL } from "../i18n/catalog";

/** Search box for a capped action list: filtering happens before
 *  the render cap, so every row stays reachable by typing. */
export function ListSearch({ locale, label, value, onChange }: {
  locale: string; label: string; value: string; onChange: (value: string) => void;
}) {
  const L = makeL(locale);
  return (
    <label className="mt-2 block text-sm">{L("Search")} <input maxLength={200} type="search" autoComplete="off"
      aria-label={label} placeholder={label} value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
  );
}
