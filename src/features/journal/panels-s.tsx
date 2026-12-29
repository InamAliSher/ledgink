// SPDX-License-Identifier: Apache-2.0

import { panelTitle } from "../../i18n/catalog";
import { type PostedEntry } from "../../core/ledger";

import { useState } from "react";


import { suggestCategory } from "../../core/categorise";



export function CategorisePanel({ entries }: { entries: PostedEntry[] }) {
  const [description, setDescription] = useState("");
  const suggestion = suggestCategory(entries, description);
  return (
    <section aria-label="Categorise suggestions" className="mt-4 rounded-lg border border-hairline bg-paper-raised px-4 py-3">
      <h2 className="text-sm font-semibold">{panelTitle("Categorise suggestion (no AI)")}</h2>
      <p className="mt-1 text-sm text-ink-muted">Word matching against your own posted history. Nothing leaves this device, no model involved.</p>
      <label className="mt-2 block text-sm">Bank description <input aria-label="Bank description" placeholder="Bank line description" value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="mt-1 w-full rounded-md border border-hairline bg-paper-raised px-2 py-1 text-sm" /></label>
      <p className="mt-2 text-sm">
        {description.trim()
          ? suggestion
            ? <>Suggested account <strong>{suggestion.account}</strong> ({suggestion.confidence}% confidence, matched {suggestion.matchedWords.join(", ")})</>
            : "No suggestion from history yet. Categorise once and it learns the words."
          : "Type a bank description to see the suggestion."}
      </p>
    </section>
  );
}

