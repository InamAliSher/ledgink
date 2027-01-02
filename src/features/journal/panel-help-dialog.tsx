// SPDX-License-Identifier: Apache-2.0
import { makeL } from "../../i18n/catalog";
import { TrapDialog } from "../../ui/TrapDialog";




export function HelpDialog({ onClose, locale = "en-AU" }: { onClose: () => void; locale?: string }) {
  const L = makeL(locale);
  const setHelp = (_v: boolean) => onClose();
  return (
      
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={() => setHelp(false)}>
          <TrapDialog label={L("Keyboard shortcuts")} onClose={onClose} className="w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl">
            <h2 className="font-semibold">{L("Keyboard shortcuts")}</h2>
            <dl className="mt-3 space-y-1 text-sm">
              {[[`${L("Arrows")} / Tab`, "Move between cells"], [`${L("Type")} / Enter / F2`, "Edit cell"], [`Enter (${L("editing")})`, "Commit, move down"], [`Tab (${L("editing")})`, "Commit, move next"], ["Esc", "Cancel edit"], ["Alt+B", "Fill balancing amount on this line"], ["Alt+D", "Duplicate line"], ["Alt+C", "Create account from typed text"], ["Alt+Enter", "Add line below"], ["Alt+T", "Add tax lines from pack"], ["Ctrl+V", "Paste rows with preview"], ["F8", "Jump to next error"], ["Ctrl+Z / Ctrl+Y", "Undo / redo"], [L("Delete"), "Clear cell"], [`Alt+${L("Backspace")}`, "Delete row"], [`Tab ${L("at last cell")}`, "Leave grid"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="font-mono text-xs">{k}</dt><dd className="text-ink-muted">{L(v ?? "")}</dd></div>
              ))}
            </dl>
            <button autoFocus className="mt-4 rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setHelp(false)}>{L("Close")}</button>
          </TrapDialog>
        </div>
  );
}


