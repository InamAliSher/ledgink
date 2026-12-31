// SPDX-License-Identifier: Apache-2.0
import { formatDate } from "../../core/dates";
import { LOCK_MODULES, MODULE_LABELS, type ModuleLocks } from "../../core/module-locks";

export function ModuleLocksMenu({ rtl, locale, journalDate, moduleLocks, setModuleLocks, setAnnounce, canManageLocks = true }: {
  rtl: boolean; locale: string; journalDate: string; moduleLocks: ModuleLocks;
  setModuleLocks: (updater: (prev: ModuleLocks) => ModuleLocks) => void;
  setAnnounce: (message: string) => void; canManageLocks?: boolean;
}) {
  return (<>
    <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">{rtl ? "ماڈیول تالے" : "Module locks"}</p>
    {LOCK_MODULES.map((module) => (
      <button key={module} disabled={!canManageLocks} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
        onClick={() => {
          const locked = moduleLocks[module];
          setModuleLocks((prev) => ({ ...prev, [module]: locked ? null : journalDate }));
          setAnnounce(locked
            ? (rtl ? `${MODULE_LABELS[module].ur} کھل گیا` : `${MODULE_LABELS[module].en} unlocked`)
            : (rtl ? `${MODULE_LABELS[module].ur} ${formatDate(journalDate, locale)} تک بند` : `${MODULE_LABELS[module].en} locked to ${formatDate(journalDate, locale)}`));
        }}>
        {moduleLocks[module]
          ? (rtl ? `${MODULE_LABELS[module].ur} کھولیں (${formatDate(moduleLocks[module]!, locale)} تک بند)` : `Unlock ${MODULE_LABELS[module].en} (locked to ${formatDate(moduleLocks[module]!, locale)})`)
          : (rtl ? `${MODULE_LABELS[module].ur} جرنل تاریخ تک بند کریں` : `Lock ${MODULE_LABELS[module].en} to journal date`)}
      </button>
    ))}
  </>);
}
