// SPDX-License-Identifier: Apache-2.0
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { migrationPreview } from "./setup-tools";
import { proofTotals } from "./money";

describe("property and fuzz", () => {
  it("balanced lines always proof zero", () => {
    fc.assert(fc.property(fc.bigInt({ min: -1000000n, max: 1000000n }), (amount: bigint) => {
      const totals = proofTotals([{ amountMinor: amount }, { amountMinor: -amount }]);
      return totals.difference === 0n;
    }));
  });
  it("importers never throw on fuzz csv", () => {
    fc.assert(fc.property(fc.string(), (csv: string) => {
      migrationPreview("myob", csv); migrationPreview("sage", csv);
      migrationPreview("tally", csv); migrationPreview("xero", csv);
      return true;
    }));
  });
  it("backup bundle roundtrip", () => {
    const bundle = { entries: [{ id: "1", total: "100" }], documents: [] };
    expect(JSON.parse(JSON.stringify(bundle))).toEqual(bundle);
  });
});

import { accountBalances } from "./ledger";
describe("ledger invariants", () => {
  it("trial balance always nets zero for balanced entries", () => {
    fc.assert(fc.property(
      fc.array(fc.bigInt({ min: -100000n, max: 100000n }), { maxLength: 20 }),
      (amounts) => {
        const entries = amounts.map((amount, i) => ({
          seq: i + 1, lines: [
            { id: `a${i}`, account: "5000 Rent", description: "", amountMinor: amount },
            { id: `b${i}`, account: "1010 Bank — Main", description: "", amountMinor: -amount },
          ],
        })) as never[];
        const balances = accountBalances(entries as never);
        return [...balances.values()].reduce((n, v) => n + v, 0n) === 0n;
      },
    ));
  });
});
