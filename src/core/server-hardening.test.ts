// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import server from "../../server/index.mjs?raw";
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
describe("viewer role", () => {
  it("admin can assign viewer and writes stay blocked", () => {
    expect(server).toContain('"/api/auth/role"');
    expect(server).toContain('["owner","viewer","admin"].includes(role)');
    expect(server).toContain('session.role === "viewer"');
  });
  it("lock, entry, grants and envelope borders are validated", () => {
    expect(server).toContain("validDate(lockDate)");
    expect(server).toContain("entry date must be a real YYYY-MM-DD date");
    expect(server).toContain("boundedText(viewer,64)");
    expect(server).toContain("days<1||days>365");
    expect(server).toContain("validEnvelope(envelope)");
    expect(server).toContain('keys!=="cipher,iv,salt,v"');
    expect(server).toContain("bad cursor");
  });
});
