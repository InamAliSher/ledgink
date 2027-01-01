// SPDX-License-Identifier: Apache-2.0
import { formatDate } from "../../core/dates";
import { LOCK_MODULES, MODULE_LABELS, type ModuleLocks } from "../../core/module-locks";
import { fill, makeL } from "../../i18n/catalog";

export function ModuleLocksMenu({ locale, journalDate, moduleLocks, setModuleLocks, setAnnounce, canManageLocks = true }: {
  locale: string; journalDate: string; moduleLocks: ModuleLocks;
  setModuleLocks: (updater: (prev: ModuleLocks) => ModuleLocks) => void;
  setAnnounce: (message: string) => void; canManageLocks?: boolean;
}) {
  const L = makeL(locale);
  const moduleName = (module: keyof typeof MODULE_LABELS) => L(MODULE_LABELS[module].en);
  return (<>
    <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-ink-muted">{L("Module locks")}</p>
    {LOCK_MODULES.map((module) => (
      <button key={module} disabled={!canManageLocks} className="rounded px-2 py-1 text-start hover:bg-accent-soft"
        onClick={() => {
          const locked = moduleLocks[module];
          setModuleLocks((prev) => ({ ...prev, [module]: locked ? null : journalDate }));
          setAnnounce(locked
            ? fill(L("{module} unlocked"), { module: moduleName(module) })
            : fill(L("{module} locked to {date}"), { module: moduleName(module), date: formatDate(journalDate, locale) }));
        }}>
        {moduleLocks[module]
          ? fill(L("Unlock {module} (locked to {date})"), { module: moduleName(module), date: formatDate(moduleLocks[module]!, locale) })
          : fill(L("Lock {module} to journal date"), { module: moduleName(module) })}
      </button>
    ))}
  </>);
}
