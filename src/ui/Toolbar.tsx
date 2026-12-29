// SPDX-License-Identifier: Apache-2.0
export function Toolbar({ label, children }: { label: string; children: React.ReactNode }) {
  return <div role="toolbar" aria-label={label} className="flex flex-wrap items-center gap-2">{children}</div>;
}
