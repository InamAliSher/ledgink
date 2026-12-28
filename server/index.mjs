// SPDX-License-Identifier: Apache-2.0
import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { DatabaseSync } from "node:sqlite";
import { createHash, randomUUID } from "node:crypto";
import { hashPassword, verifyPassword } from "./password.mjs";

const db = new DatabaseSync(process.env.LEDGINK_DB ?? "ledgink.db");
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY, body TEXT, hash TEXT, owner TEXT);
CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY, body TEXT, owner TEXT);
CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, pass_hash TEXT, role TEXT DEFAULT 'owner');
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, name TEXT, role TEXT, expires_at INTEGER);
CREATE TABLE IF NOT EXISTS sync_blobs(room TEXT, seq INTEGER PRIMARY KEY AUTOINCREMENT, envelope TEXT, owner TEXT);`);
for (const sql of ["ALTER TABLE entries ADD COLUMN owner TEXT","ALTER TABLE documents ADD COLUMN owner TEXT","ALTER TABLE sessions ADD COLUMN expires_at INTEGER","ALTER TABLE sync_blobs ADD COLUMN owner TEXT"]) { try { db.exec(sql); } catch {} }
const app = new Hono();
const hash = (value) => createHash("sha256").update(value).digest("hex");
const auth=(c)=>{const t=c.req.header("authorization")?.replace("Bearer ","");const s=t?db.prepare("SELECT name,role,expires_at FROM sessions WHERE token=?").get(hash(t)):null;return s&&(!s.expires_at||s.expires_at>Date.now())?s:null};
app.get("/api/health", (c) => c.json({ ok: true, server: "hono-sqlite" }));
app.post("/api/auth/register", async (c) => {
  const { name, password } = await c.req.json();
  if (!name || !password) return c.json({ error: "name and password required" }, 400);
  try { db.prepare("INSERT INTO users(name, pass_hash) VALUES (?,?)").run(name, hashPassword(password)); }
  catch { return c.json({ error: "user exists" }, 409); }
  return c.json({ ok: true });
});
const loginFails=new Map();
app.post("/api/auth/login", async (c) => {
  const ip=process.env.LEDGINK_TRUST_PROXY==="1"?(c.req.header("x-forwarded-for")?.split(",")[0]?.trim()??"local"):"local";
  const { name, password } = await c.req.json().catch(()=>({}));
  if(typeof name!=="string"||typeof password!=="string"||!name||password.length<8) return c.json({error:"name and 8+ character password required"},400);
  const key=`${ip}:${name.toLowerCase()}`;
  const rec=loginFails.get(key);
  if(rec&&rec.n>=10&&Date.now()-rec.at<15*60*1000) return c.json({error:"too many attempts"},429);
  const row = db.prepare("SELECT pass_hash, role FROM users WHERE name=?").get(name);
  if (!row || !verifyPassword(password ?? "", row.pass_hash)) { const r=loginFails.get(key)??{n:0,at:Date.now()}; r.n++; r.at=Date.now(); loginFails.set(key,r); return c.json({ error: "invalid login" }, 401); } loginFails.delete(key);
  const token = randomUUID();
  db.prepare("INSERT INTO sessions VALUES (?,?,?,?)").run(hash(token), name, row.role ?? "owner", Date.now() + 30*24*60*60*1000);
  return c.json({ ok: true, token, role: row.role ?? "owner" });
});
app.post("/api/auth/logout", (c) => { const t=c.req.header("authorization")?.replace("Bearer ",""); if(t) db.prepare("DELETE FROM sessions WHERE token=?").run(hash(t)); return c.json({ok:true}); });
for (const table of ["entries", "documents"]) {
  app.get(`/api/${table}`, (c) => { const s=auth(c); if(!s) return c.json({error:"login required"},401); return c.json(db.prepare(`SELECT body FROM ${table} WHERE owner=?`).all(s.name).map((row)=>JSON.parse(row.body))); });
  app.post(`/api/${table}`, async (c) => {
    const token = c.req.header("authorization")?.replace("Bearer ", "");
    const session = auth(c);
    if (!session) return c.json({ error: "login required" }, 401);
    if (session.role === "viewer") return c.json({ error: "viewer cannot write" }, 403);
    const body = await c.req.json().catch(()=>null);
    if(!body||typeof body!=="object"||Array.isArray(body)) return c.json({error:"object body required"},400);
    if(table==="entries"){ const lines=body.lines; if(!Array.isArray(lines)||lines.length<2) return c.json({error:"entry needs 2+ lines"},400);
      let total=0n; for(const l of lines){ try{ total+=BigInt(l.amountMinor); }catch{ return c.json({error:"line amountMinor must be integer minor units"},400); } if(!l.account) return c.json({error:"line account required"},400); }
      if(total!==0n) return c.json({error:"entry must balance to zero"},400); if(body.hash!==undefined&&!/^[0-9a-f]{64}$/.test(body.hash)) return c.json({error:"entry hash must be sha256 hex"},400); if(body.prevHash!==undefined&&!/^[0-9a-f]{64}$/.test(body.prevHash)) return c.json({error:"entry prevHash must be sha256 hex"},400); }
    const id = body.id ?? randomUUID();
    const stored = { ...body, id };
    if (table === "entries") {
      try{db.prepare("INSERT INTO entries VALUES (?,?,?,?)").run(id, JSON.stringify(stored), hash(JSON.stringify(stored)), session.name);}catch{return c.json({error:"entry exists, append-only"},409);}
    } else {
      db.prepare("INSERT OR REPLACE INTO documents VALUES (?,?,?)").run(id, JSON.stringify(stored), session.name);
    }
    return c.json(stored, 201);
  });
  app.delete(`/api/${table}/:id`, (c) => {
    const session = auth(c);
    if (!session || session.role === "viewer") return c.json({ error: "login required" }, 401);
    if (table === "entries") return c.json({ error: "entries are append-only" }, 403);
    db.prepare(`DELETE FROM ${table} WHERE id=? AND owner=?`).run(c.req.param("id"), session.name);
    return c.json({ ok: true });
  });
}
app.get("/api/backup", (c) => { const s=auth(c); if(!s) return c.json({error:"login required"},401); return c.json({entries: db.prepare("SELECT body FROM entries WHERE owner=?").all(s.name).map((r)=>JSON.parse(r.body)), documents: db.prepare("SELECT body FROM documents WHERE owner=?").all(s.name).map((r)=>JSON.parse(r.body))}); });
app.post("/api/restore", async (c) => {
  const s=auth(c); if(!s||s.role==="viewer") return c.json({error:"login required"},401);
  const bundle = await c.req.json();
  for (const entry of bundle.entries ?? []) {
    try{db.prepare("INSERT INTO entries VALUES (?,?,?,?)").run(entry.id ?? randomUUID(), JSON.stringify(entry), hash(JSON.stringify(entry)), s.name);}catch{}
  }
  for (const doc of bundle.documents ?? []) {
    db.prepare("INSERT OR REPLACE INTO documents VALUES (?,?,?)").run(doc.id ?? randomUUID(), JSON.stringify(doc), s.name);
  }
  return c.json({ ok: true });
});
// Self-hosted relay: encrypted blobs only, server never sees plaintext
// or passphrase. Envelope shape validated, content opaque.
app.post("/api/sync/:room", async (c) => {
  const s=auth(c);
  if(!s||s.role==="viewer") return c.json({error:"login required"},401);
  if(!/^[a-z0-9-]{1,64}$/i.test(c.req.param("room"))) return c.json({error:"bad room"},400);
  const envelope = await c.req.json();
  if (envelope?.v !== 1 || !envelope.salt || !envelope.iv || !envelope.cipher
    || JSON.stringify(envelope).length > 10_000_000)
    return c.json({ error: "encrypted envelope required" }, 400);
  db.prepare("INSERT INTO sync_blobs(room, envelope, owner) VALUES (?,?,?)")
    .run(c.req.param("room"), JSON.stringify(envelope), s.name);
  return c.json({ ok: true }, 201);
});
app.get("/api/sync/:room", (c) => { const s=auth(c); if(!s) return c.json({error:"login required"},401);
  const since = Number(c.req.query("since") ?? 0);
  const rows = db.prepare("SELECT seq, envelope FROM sync_blobs WHERE room=? AND owner=? AND seq>? ORDER BY seq")
    .all(c.req.param("room"), s.name, Number.isFinite(since) ? since : 0);
  return c.req.query("since") === undefined
    ? c.json(rows.map((row) => JSON.parse(row.envelope)))
    : c.json({ cursor: rows.at(-1)?.seq ?? since, items: rows.map((row) => ({ seq: row.seq, envelope: JSON.parse(row.envelope) })) }); });
app.use("/*", serveStatic({ root: "./dist" }));
serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 8080) });
console.log("Ledgink Hono SQLite server listening");
