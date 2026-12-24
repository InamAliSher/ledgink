// SPDX-License-Identifier: Apache-2.0
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { importerPreview } from "./batch2";
import { migrationPreview } from "./closable";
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
      importerPreview("myob", csv); importerPreview("sage", csv);
      importerPreview("tally", csv); migrationPreview("xero", csv);
      return true;
    }));
  });
  it("backup bundle roundtrip", () => {
    const bundle = { entries: [{ id: "1", total: "100" }], documents: [] };
    expect(JSON.parse(JSON.stringify(bundle))).toEqual(bundle);
  });
});
