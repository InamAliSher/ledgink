// SPDX-License-Identifier: Apache-2.0
import { useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { dirSign, duration, spring } from "../../motion/tokens";
import { ProofBar } from "../journal/panels";
import { proofTotals } from "../../core/money";

const PALETTE = ["New journal", "Reconcile bank", "Trial balance", "Close period"];

export function Playground({ dir = "ltr" }: { dir?: "ltr" | "rtl" }) {
  const [balanced, setBalanced] = useState(true);
  const [stamp, setStamp] = useState<"draft" | "queued" | "posted">("draft");
  const [selected, setSelected] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const totals = proofTotals(balanced
    ? [{ amountMinor: 8500000n }, { amountMinor: -8500000n }]
    : [{ amountMinor: 8500000n }, { amountMinor: -8000000n }]);

  return (
    <section aria-label="Motion playground" className="mx-auto max-w-5xl space-y-8 p-6">
      <div>
        <h1 className="text-xl font-semibold">Motion playground</h1>
        <p className="text-sm text-ink-muted">House springs validated here before they spread. Money swaps instantly; only the trace, rail and stamp move.</p>
      </div>

      <div>
        <h2 className="text-sm font-semibold">Proof settle</h2>
        <ProofBar totals={totals} currency="PKR" locale="en-AU" valid />
        <button className="mt-2 rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft" onClick={() => setBalanced((b) => !b)}>
          Toggle balance
        </button>
      </div>

      <div>
        <h2 className="text-sm font-semibold">Posting stamp — honest states</h2>
        <div className="relative mt-2 flex h-24 items-center gap-4 rounded-lg border border-hairline bg-paper-raised px-4">
          <span className="text-sm">Journal JE-0001 · PKR 85,000.00</span>
          <AnimatePresence mode="wait">
            <m.span key={stamp} initial={{ opacity: 0, scale: 1.25, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: -3 }}
              exit={{ opacity: 0 }} transition={spring.stamp}
              className={`rounded border-2 px-2 py-0.5 font-mono text-xs font-semibold uppercase tracking-widest ${stamp === "posted" ? "border-proof-ok text-proof-ok" : "border-warning text-warning"}`}>
              {stamp === "draft" ? "Draft" : stamp === "queued" ? "Queued — not posted" : "Posted"}
            </m.span>
          </AnimatePresence>
          <span className="ms-auto flex gap-2">
            <button className="rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setStamp("queued")}>Queue</button>
            <button className="rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setStamp("posted")}>Confirm post</button>
            <button className="rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setStamp("draft")}>Reset</button>
          </span>
        </div>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="text-sm font-semibold">Palette rail glide</h2>
          <ul className="relative mt-2 rounded-lg border border-hairline bg-paper-raised p-1">
            {PALETTE.map((item, i) => (
              <li key={item} className="relative">
                {selected === i && <m.span layoutId="palette-rail" transition={spring.glide} className="absolute inset-0 rounded-md bg-accent-soft" aria-hidden />}
                <button className="relative block w-full rounded-md px-3 py-2 text-start text-sm" onClick={() => setSelected(i)}>{item}</button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Overlay ladder — drawer</h2>
          <button className="mt-2 rounded-md border border-hairline px-3 py-1 text-sm hover:bg-accent-soft" onClick={() => setDrawer(true)}>Open drawer</button>
          <AnimatePresence>
            {drawer && (
              <>
                <m.div className="fixed inset-0 bg-black/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: duration.fast }} onClick={() => setDrawer(false)} />
                <m.aside role="dialog" aria-label="Example drawer"
                  className="fixed inset-y-0 end-0 w-80 border-s border-hairline bg-paper-raised p-5 shadow-xl"
                  initial={{ x: `${100 * dirSign(dir)}%` }} animate={{ x: 0 }} exit={{ x: `${100 * dirSign(dir)}%` }} transition={spring.settle}>
                  <h3 className="font-semibold">Drawer</h3>
                  <p className="mt-1 text-sm text-ink-muted">Quietest overlay first: tooltip → popover → toast → banner → drawer → sheet → modal.</p>
                  <button className="mt-4 rounded-md border border-hairline px-3 py-1 text-sm" onClick={() => setDrawer(false)}>Close</button>
                </m.aside>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
