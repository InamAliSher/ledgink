// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const server = readFileSync(new URL("../../server/index.mjs", import.meta.url), "utf8");
describe("server hardening", () => {
  it("documents upsert is owner-scoped, never REPLACE", () => {
    expect(server).not.toContain("INSERT OR REPLACE INTO documents");
    expect(server).toContain("WHERE documents.owner=excluded.owner");
  });
  it("restore shares entry validation", () => {
    expect(server.match(/validateEntry\(/g)?.length).toBeGreaterThanOrEqual(3);
  });
  it("register enforces the login password policy", () => {
    expect(server).toContain("password.length<8||password.length>256");
  });
  it("security headers middleware present", () => {
    expect(server).toContain("frame-ancestors 'none'");
    expect(server).toContain("X-Content-Type-Options");
  });
});
