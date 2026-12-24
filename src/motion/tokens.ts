// SPDX-License-Identifier: Apache-2.0
// House motion tokens. Alive interface, immovable accounting:
// money values swap instantly, never roll through false balances.
export const duration = { instant: 0, fast: 0.12, base: 0.2, slow: 0.32 } as const;
export const ease = {
  out: [0.16, 1, 0.3, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
};
// Weighted fountain pen: quick to start, settles without bounce on money.
export const spring = {
  settle: { type: "spring", stiffness: 420, damping: 34, mass: 0.9 } as const,
  glide: { type: "spring", stiffness: 520, damping: 42, mass: 0.8 } as const,
  stamp: { type: "spring", stiffness: 640, damping: 30, mass: 1 } as const,
};
/** Transforms do not auto-flip in RTL; multiply translateX by this. */
export const dirSign = (dir: "ltr" | "rtl") => (dir === "rtl" ? -1 : 1);
