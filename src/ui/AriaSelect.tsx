// SPDX-License-Identifier: Apache-2.0
import { Button, Label, ListBox, ListBoxItem, Popover, Select, SelectValue } from "react-aria-components";

export function AriaSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select aria-label={label} selectedKey={value}
      onSelectionChange={(key) => onChange(String(key))} className="inline-block">
      <Label className="sr-only">{label}</Label>
      <Button className="rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm">
        <SelectValue />
        <span aria-hidden="true"> ▾</span>
      </Button>
      <Popover className="rounded-lg border border-hairline bg-paper-raised p-1 shadow-xl">
        <ListBox>
          {options.map((option) => (
            <ListBoxItem key={option.value} id={option.value}
              className="cursor-pointer rounded px-2 py-1 text-sm data-[focused]:bg-accent-soft">
              {option.label}
            </ListBoxItem>
          ))}
        </ListBox>
      </Popover>
    </Select>
  );
}
