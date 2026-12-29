// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";

import { AriaSelect } from "../../ui/AriaSelect";

import { roleLabel, type Role } from "../../core/roles";



export function RolesPanel({ role, onChange }: { role: Role; onChange: (role: Role) => void }) {
  return (
    <section aria-label="Local role" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Local role")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        One device, one role at a time. Viewer can read everything and post nothing.
      </p>
      <AriaSelect label="Role" value={role}
        onChange={(value) => onChange(value as Role)}
        options={(["owner", "bookkeeper", "viewer"] as Role[]).map((r) => ({ value: r, label: roleLabel(r) }))} />
    </section>
  );
}

