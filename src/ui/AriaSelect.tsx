// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";
import { Button, Label, ListBox, ListBoxItem, Popover, Select, SelectValue } from "react-aria-components";
import { boundedOptions, MAX_RENDERED_ROWS } from "../core/list-cap";
import { makeL } from "../i18n/catalog";
import { ListCapNote } from "./ListCapNote";

export function AriaSelect({ label, value, onChange, options, dark = false, hideLabelMobile = false, locale = "en-AU" }: {
  label: string; value: string; onChange: (value: string) => void; dark?: boolean; hideLabelMobile?: boolean; locale?: string;
  options: { value: string; label: string }[];
}) {
  const L = makeL(locale);
  const [query, setQuery] = useState("");
  const bounded = boundedOptions(options, value, query);
  const searchable = options.length > MAX_RENDERED_ROWS;
  return (
    <Select selectedKey={value}
      onSelectionChange={(key) => { onChange(String(key)); setQuery(""); }} className="inline-block">
      <Label className={dark ? "sr-only" : hideLabelMobile ? "sr-only sm:not-sr-only sm:mb-0.5 sm:block sm:text-xs sm:text-ink-muted" : "mb-0.5 block text-xs text-ink-muted"}>{label}</Label>
      <Button className={dark ? "rounded-md border border-[var(--hairline)] bg-[var(--sidebar-hover)] px-2 py-1 text-sm text-[var(--sidebar-text)]" : "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm"}>
        <SelectValue />
        <span aria-hidden="true"> ▾</span>
      </Button>
      <Popover className="z-50 max-h-[min(32rem,calc(100vh-2rem))] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-lg border border-hairline bg-paper-raised p-1 shadow-xl">
        {searchable && (
          <input maxLength={200} type="search" autoComplete="off" aria-label={L("Search")} placeholder={L("Search")}
            value={query} onChange={(e) => setQuery(e.target.value)}
            className="mb-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" />
        )}
        <ListBox>
          {bounded.visible.map((option) => (
            <ListBoxItem key={option.value} id={option.value} textValue={option.label}
              className="cursor-pointer rounded px-2 py-1 text-sm data-[focused]:bg-accent-soft">
              {option.label}
            </ListBoxItem>
          ))}
        </ListBox>
        {searchable && <ListCapNote capped={bounded} locale={locale} />}
      </Popover>
    </Select>
  );
}
