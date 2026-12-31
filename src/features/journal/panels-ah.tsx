// SPDX-License-Identifier: Apache-2.0
import { TrapDialog } from "../../ui/TrapDialog";




export function HelpDialog({ onClose }: { onClose: () => void }) {
  const setHelp = (_v: boolean) => onClose();
  return (
      
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/30" onClick={() => setHelp(false)}>
          <TrapDialog label="Keyboard shortcuts" onClose={onClose} className="w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-hairline bg-paper-raised p-5 shadow-xl">
            <h2 className="font-semibold">Keyboard shortcuts</h2>
            <dl className="mt-3 space-y-1 text-sm">
              {[["Arrows / Tab", "Move between cells"], ["Type / Enter / F2", "Edit cell"], ["Enter (editing)", "Commit, move down"], ["Tab (editing)", "Commit, move next"], ["Esc", "Cancel edit"], ["Alt+B", "Fill balancing amount on this line"], ["Alt+D", "Duplicate line"], ["Alt+C", "Create account from typed text"], ["Alt+Enter", "Add line below"], ["Alt+T", "Add tax lines from pack"], ["Ctrl+V", "Paste rows with preview"], ["F8", "Jump to next error"], ["Ctrl+Z / Ctrl+Y", "Undo / redo"], ["Delete", "Clear cell"], ["Alt+Backspace", "Delete row"], ["Tab at last cell", "Leave grid"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="font-mono text-xs">{k}</dt><dd className="text-ink-muted">{v}</dd></div>
              ))}
            </dl>
            <button autoFocus className="mt-4 rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setHelp(false)}>Close</button>
          </TrapDialog>
        </div>
  );
}


