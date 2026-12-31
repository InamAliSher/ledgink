// SPDX-License-Identifier: Apache-2.0
import { useEffect, useRef, type ReactNode } from "react";

/** Shared modal wrapper: focus moves in on open, Tab cycles inside,
 *  Escape closes (when onClose given), focus returns to the opener. */
export function TrapDialog({ label, className, onClose, children }: {
  label: string; className?: string; onClose?: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>("[autofocus], input, button, select, textarea, a[href], [tabindex]:not([tabindex='-1'])");
    (first ?? el)?.focus();
    return () => { opener?.focus?.(); };
  }, []);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={className}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Escape" && onClose) { e.stopPropagation(); onClose(); return; }
        if (e.key !== "Tab") return;
        const items = [...(ref.current?.querySelectorAll<HTMLElement>("input:not([disabled]), button:not([disabled]), select, textarea, a[href], [tabindex]:not([tabindex='-1'])") ?? [])]
          .filter((n) => n.offsetParent !== null || n === document.activeElement);
        if (!items.length) { e.preventDefault(); return; }
        const first = items[0]!, last = items[items.length - 1]!;
        if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }}>
      {children}
    </div>
  );
}
