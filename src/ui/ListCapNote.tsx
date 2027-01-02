// SPDX-License-Identifier: Apache-2.0
import { formatNumber } from "../core/dates";
import type { CappedList } from "../core/list-cap";
import { pluralText } from "../i18n/plurals";

/** Localised truncation count under a capped list; renders nothing
 *  when the whole list is visible. */
export function ListCapNote({ capped, locale }: { capped: CappedList<unknown>; locale: string }) {
  if (capped.hidden <= 0) return null;
  return (
    <p className="mt-2 text-xs text-ink-muted" role="note">
      {pluralText(locale, capped.hidden, "hiddenRows", {
        shown: formatNumber(capped.shown, locale),
        total: formatNumber(capped.total, locale),
      })}
    </p>
  );
}
