// SPDX-License-Identifier: Apache-2.0
export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </div>
  );
}
