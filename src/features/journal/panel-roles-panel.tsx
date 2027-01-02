// SPDX-License-Identifier: Apache-2.0

import { panelTitle, makeL } from "../../i18n/catalog";

import { AriaSelect } from "../../ui/AriaSelect";

import { type Role } from "../../core/roles";



export function RolesPanel({ role, onChange, locale = "en-AU" }: { role: Role; onChange: (role: Role) => void; locale?: string }) {
  const L = makeL(locale);
  const label = (r: Role) => r === "owner" ? L("Owner") : r === "bookkeeper" ? L("Bookkeeper") : L("Viewer (read-only)");
  return (
    <section aria-label={L("Local role")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Local role")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("One device, one role at a time. Viewer can read everything and post nothing.")}
      </p>
      <AriaSelect locale={locale} label={L("Role")} value={role}
        onChange={(value) => onChange(value as Role)}
        options={(["owner", "bookkeeper", "viewer"] as Role[]).map((r) => ({ value: r, label: label(r) }))} />
    </section>
  );
}

