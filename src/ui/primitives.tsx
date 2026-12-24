// SPDX-License-Identifier: Apache-2.0
export const inputCls = "rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm";
export const panelCls = "mt-4 rounded-xl border border-hairline bg-paper-raised px-4 py-3";
export function Eyebrow({ children }: { children: string }) {
  return <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">{children}</p>;
}
