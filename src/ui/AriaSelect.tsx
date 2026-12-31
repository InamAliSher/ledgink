// SPDX-License-Identifier: Apache-2.0
import { Button, Label, ListBox, ListBoxItem, Popover, Select, SelectValue } from "react-aria-components";

export function AriaSelect({ label, value, onChange, options, dark = false, hideLabelMobile = false }: {
  label: string; value: string; onChange: (value: string) => void; dark?: boolean; hideLabelMobile?: boolean;
  options: { value: string; label: string }[];
}) {
  return (
    <Select selectedKey={value}
      onSelectionChange={(key) => onChange(String(key))} className="inline-block">
      <Label className={dark ? "sr-only" : hideLabelMobile ? "sr-only sm:not-sr-only sm:mb-0.5 sm:block sm:text-xs sm:text-ink-muted" : "mb-0.5 block text-xs text-ink-muted"}>{label}</Label>
      <Button className={dark ? "rounded-md border border-[var(--hairline)] bg-[var(--sidebar-hover)] px-2 py-1 text-sm text-[var(--sidebar-text)]" : "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm"}>
        <SelectValue />
        <span aria-hidden="true"> ▾</span>
      </Button>
      <Popover className="z-50 max-w-[calc(100vw-2rem)] rounded-lg border border-hairline bg-paper-raised p-1 shadow-xl">
        <ListBox>
          {options.map((option) => (
            <ListBoxItem key={option.value} id={option.value} textValue={option.label}
              className="cursor-pointer rounded px-2 py-1 text-sm data-[focused]:bg-accent-soft">
              {option.label}
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </Select>
  );
}
