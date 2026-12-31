// SPDX-License-Identifier: Apache-2.0
import { useEffect, useRef, type RefObject } from "react";
// Keep DOM focus glued to the logical grid focus after every render, so
// rapid key repeat and newly added rows never lose the caret. Focus lost
// to <body> is reclaimed only when a row was just added (Alt+Enter):
// plain Tab-exit and first mount keep normal browser focus order.
export function useFocusGlue(opts: {
  gridRef: RefObject<HTMLDivElement | null>;
  focus: { r: number; c: number };
  mode: string;
  modeRef: RefObject<string>;
  linesLength: number;
}) {
  const prevLinesLength = useRef(opts.linesLength);
  const { gridRef, focus, mode, modeRef, linesLength } = opts;
  useEffect(() => {
    const grew = linesLength > prevLinesLength.current;
    prevLinesLength.current = linesLength;
    if (modeRef.current === "nav") {
      const el = gridRef.current?.querySelector<HTMLElement>(`[data-cell="${focus.r}-${focus.c}"]`);
      if (el && document.activeElement !== el && (gridRef.current?.contains(document.activeElement) || (grew && document.activeElement === document.body))) el.focus();
    }
  }, [focus, mode, linesLength, gridRef, modeRef]);
}
