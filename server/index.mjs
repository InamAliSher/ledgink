// SPDX-License-Identifier: Apache-2.0
import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "./password.mjs";

const db = new DatabaseSync(process.env.LEDGINK_DB ?? "ledgink.db");
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY, body TEXT, hash TEXT);
CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY, body TEXT);
CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, pass_hash TEXT, role TEXT DEFAULT 'owner');
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, name TEXT, role TEXT, expires_at INTEGER);
try { db.exec('ALTER TABLE sessions ADD COLUMN expires_at INTEGER'); } catch {}
CREATE TABLE IF NOT EXISTS sync_blobs(room TEXT, seq INTEGER PRIMARY KEY AUTOINCREMENT, envelope TEXT);`);
const app = new Hono();
const hash = (value) => createHash("sha256").update(value).digest("hex");
app.get("/api/health", (c) => c.json({ ok: true, server: "hono-sqlite" }));
app.post("/api/auth/register", async (c) => {
  const { name, password } = await c.req.json();
  if (!name || !password) return c.json({ error: "name and password required" }, 400);
  try { db.prepare("INSERT INTO users(name, pass_hash) VALUES (?,?)").run(name, hashPassword(password)); }
  catch { return c.json({ error: "user exists" }, 409); }
  return c.json({ ok: true });
});
app.post("/api/auth/login", async (c) => {
  const { name, password } = await c.req.json();
  const row = db.prepare("SELECT pass_hash, role FROM users WHERE name=?").get(name);
  if (!row || !verifyPassword(password ?? "", row.pass_hash)) return c.json({ error: "invalid login" }, 401);
  const token = randomUUID();
  db.prepare("INSERT INTO sessions VALUES (?,?,?,?)").run(token, name, row.role ?? "owner", Date.now() + 30*24*60*60*1000);
  return c.json({ ok: true, token, role: row.role ?? "owner" });
});
for (const table of ["entries", "documents"]) {
  app.get(`/api/${table}`, (c) => c.json(db.prepare(`SELECT body FROM ${table}`).all()
    .map((row) => JSON.parse(row.body))));
  app.post(`/api/${table}`, async (c) => {
    const token = c.req.header("authorization")?.replace("Bearer ", "");
    const session = token ? db.prepare("SELECT role, expires_at FROM sessions WHERE token=?").get(token) : null;
    if (!session || (session.expires_at && session.expires_at < Date.now())) return c.json({ error: "login required" }, 401);
    if (session.role === "viewer") return c.json({ error: "viewer cannot write" }, 403);
    const body = await c.req.json();
    const id = body.id ?? randomUUID();
    const stored = { ...body, id };
    if (table === "entries") {
      db.prepare("INSERT OR REPLACE INTO entries VALUES (?,?,?)")
        .run(id, JSON.stringify(stored), hash(JSON.stringify(stored)));
    } else {
      db.prepare("INSERT OR REPLACE INTO documents VALUES (?,?)").run(id, JSON.stringify(stored));
    }
    return c.json(stored, 201);
  });
  app.delete(`/api/${table}/:id`, (c) => {
    const token = c.req.header("authorization")?.replace("Bearer ", "");
    const session = token ? db.prepare("SELECT role, expires_at FROM sessions WHERE token=?").get(token) : null;
    if (!session || session.role === "viewer" || (session.expires_at && session.expires_at < Date.now())) return c.json({ error: "login required" }, 401);
    db.prepare(`DELETE FROM ${table} WHERE id=?`).run(c.req.param("id"));
    return c.json({ ok: true });
  });
}
app.get("/api/backup", (c) => c.json({
  entries: db.prepare("SELECT body FROM entries").all().map((r) => JSON.parse(r.body)),
  documents: db.prepare("SELECT body FROM documents").all().map((r) => JSON.parse(r.body)),
}));
app.post("/api/restore", async (c) => {
  const bundle = await c.req.json();
  for (const entry of bundle.entries ?? []) {
    db.prepare("INSERT OR REPLACE INTO entries VALUES (?,?,?)")
      .run(entry.id ?? randomUUID(), JSON.stringify(entry), hash(JSON.stringify(entry)));
  }
  for (const doc of bundle.documents ?? []) {
    db.prepare("INSERT OR REPLACE INTO documents VALUES (?,?)")
      .run(doc.id ?? randomUUID(), JSON.stringify(doc));
  }
  return c.json({ ok: true });
});
// Self-hosted relay: encrypted blobs only, server never sees plaintext
// or passphrase. Envelope shape validated, content opaque.
app.post("/api/sync/:room", async (c) => {
  const envelope = await c.req.json();
  if (envelope?.v !== 1 || !envelope.salt || !envelope.iv || !envelope.cipher)
    return c.json({ error: "encrypted envelope required" }, 400);
  db.prepare("INSERT INTO sync_blobs(room, envelope) VALUES (?,?)")
    .run(c.req.param("room"), JSON.stringify(envelope));
  return c.json({ ok: true }, 201);
});
app.get("/api/sync/:room", (c) => c.json(
  db.prepare("SELECT envelope FROM sync_blobs WHERE room=? ORDER BY seq")
    .all(c.req.param("room")).map((row) => JSON.parse(row.envelope))));
app.use("/*", serveStatic({ root: "./dist" }));
serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 8080) });
console.log("Ledgink Hono SQLite server listening");
