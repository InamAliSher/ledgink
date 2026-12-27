// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { parseSnapshot, shouldSnapshot } from "./snapshot";

describe("hourly snapshot", () => {
  it("parses only complete snapshots and refreshes hourly", () => {
    const raw = JSON.stringify({ at: 1_000, json: "{}" });
    expect(parseSnapshot(raw)).toEqual({ at: 1_000, json: "{}" });
    expect(parseSnapshot("not json")).toBeNull();
    expect(parseSnapshot(JSON.stringify({ at: "x", json: "{}" }))).toBeNull();
    expect(shouldSnapshot(raw, 1_000 + 3_600_000)).toBe(false);
    expect(shouldSnapshot(raw, 1_000 + 3_600_001)).toBe(true);
    expect(shouldSnapshot(null, 1_000)).toBe(true);
  });
});
