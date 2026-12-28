// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { attachmentHash } from "./attachments-idb";
describe("attachment hash", () => {
  it("sha256 of blob content", async () => {
    expect(await attachmentHash(new Blob(["abc"]))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
