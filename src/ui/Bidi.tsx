// SPDX-License-Identifier: Apache-2.0
import type { ReactNode } from "react";
/** Bidi isolation for user-typed text (contact names, descriptions,
 *  SKUs) rendered inside a sentence or table in the opposite
 *  direction: without it, trailing numbers and punctuation jump to
 *  the wrong end of the name in Urdu/Arabic. <bdi> isolates the
 *  embedded run; the stored value is never rewritten. */
export function Bidi({ children }: { children: ReactNode }) {
  return <bdi>{children}</bdi>;
}
