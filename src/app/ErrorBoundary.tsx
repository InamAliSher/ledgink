// SPDX-License-Identifier: Apache-2.0
import { Component, type ReactNode } from "react";
import { makeL } from "../i18n/catalog";

/** Last-resort boundary: a crash shows recovery, never a blank page.
 *  Local data is untouched; export still works after reload. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    const L = makeL(document.documentElement.lang || "en-AU");
    return (
      <main className="mx-auto max-w-xl p-8">
        <h1 className="text-xl font-semibold">{L("Something broke in the interface")}</h1>
        <p className="mt-2 text-sm text-ink-muted">
          {L("Your books are stored locally and were not touched. Reload to continue; if it repeats, export a backup first from a fresh load.")}
        </p>
        <button className="mt-4 rounded-md bg-accent px-4 py-1 font-medium text-on-accent"
          onClick={() => location.reload()}>
          {L("Reload Ledgink")}
        </button>
      </main>
    );
  }
}
