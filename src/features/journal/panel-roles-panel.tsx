// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";

import { AriaSelect } from "../../ui/AriaSelect";

import { roleLabel, type Role } from "../../core/roles";



export function RolesPanel({ role, onChange, locale = "en-AU" }: { role: Role; onChange: (role: Role) => void; locale?: string }) {
  const ur = locale === "ur-PK";
  const L = (en: string, urText: string) => ur ? urText : en;
  const label = (r: Role) => ur ? (r === "owner" ? "مالک" : r === "bookkeeper" ? "بک کیپر" : "ناظر (صرف پڑھیں)") : roleLabel(r);
  return (
    <section aria-label={L("Local role", "مقامی کردار")} className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Local role")}</h2>
      <p className="mt-1 text-sm text-ink-muted">
        {L("One device, one role at a time. Viewer can read everything and post nothing.", "ایک ڈیوائس، ایک وقت میں ایک کردار۔ ناظر سب پڑھ سکتا ہے، کچھ پوسٹ نہیں کر سکتا۔")}
      </p>
      <AriaSelect label={L("Role", "کردار")} value={role}
        onChange={(value) => onChange(value as Role)}
        options={(["owner", "bookkeeper", "viewer"] as Role[]).map((r) => ({ value: r, label: label(r) }))} />
    </section>
  );
}

