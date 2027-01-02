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
CREATE TABLE IF NOT EXISTS sync_blobs(room TEXT, seq INTEGER PRIMARY KEY AUTOINCREMENT, envelope TEXT, owner TEXT); CREATE TABLE IF NOT EXISTS grants(owner TEXT, viewer TEXT, room TEXT, expires_at INTEGER, PRIMARY KEY(owner, viewer, room)); CREATE TABLE IF NOT EXISTS locks(owner TEXT PRIMARY KEY, lock_date TEXT);`);
for (const sql of ["ALTER TABLE entries ADD COLUMN owner TEXT","ALTER TABLE documents ADD COLUMN owner TEXT","ALTER TABLE sessions ADD COLUMN expires_at INTEGER","ALTER TABLE sync_blobs ADD COLUMN owner TEXT"]) { try { db.exec(sql); } catch {} }
const app = new Hono();
app.use("*", async (c, next) => { if (Number(c.req.header("content-length") ?? 0) > 5_000_000) return c.json({ error: "body too large" }, 413); const origin=process.env.LEDGINK_CORS_ORIGIN??""; if(c.req.method==="OPTIONS"){ return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET,POST,DELETE,OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Max-Age":"86400"}}); } await next(); c.header("Access-Control-Allow-Origin",origin); c.header("X-Content-Type-Options","nosniff"); c.header("Referrer-Policy","no-referrer"); c.header("X-Frame-Options","DENY"); c.header("Content-Security-Policy","default-src 'self'; frame-ancestors 'none'"); });
// Streamed body cap: content-length can lie or be absent (chunked),
// so count bytes as they arrive and stop past the cap.
async function readJson(c, max = 5_000_000) {
  const body = c.req.raw.body;
  if (!body) return null;
  const reader = body.getReader(); const chunks = []; let total = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break;
    total += value.byteLength;
    if (total > max) { await reader.cancel().catch(() => {}); return undefined; }
    chunks.push(value); }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return null; }
}
// A corrupt stored row must not crash the whole list/backup/sync
// response: it is skipped, valid rows still return, and the sync
// cursor still advances past it.
const storedJson=(text)=>{ try { const v=JSON.parse(text); return v&&typeof v==="object"&&!Array.isArray(v)?v:null; } catch { return null; } };
const storedRows=(rows)=>rows.map((row)=>storedJson(row.body)).filter(Boolean);
const hash = (value) => createHash("sha256").update(value).digest("hex");
const auth=(c)=>{const t=c.req.header("authorization")?.replace("Bearer ","");const s=t?db.prepare("SELECT name,role,expires_at FROM sessions WHERE token=?").get(hash(t)):null;return s&&(!s.expires_at||s.expires_at>Date.now())?s:null};
app.get("/api/health", (c) => c.json({ ok: true, server: "hono-sqlite" }));
const registerFails=new Map();
app.post("/api/auth/register", async (c) => {
  const ip=process.env.LEDGINK_TRUST_PROXY==="1"?(c.req.header("x-forwarded-for")?.split(",")[0]?.trim()??"local"):"local";
  const rec=registerFails.get(ip);
  if(rec&&rec.n>=20&&Date.now()-rec.at<15*60*1000) return c.json({error:"too many attempts"},429);
  const { name, password } = await readJson(c) ?? {};
  if (typeof name!=="string"||typeof password!=="string"||!name||name.length>64||password.length<8||password.length>256) return c.json({ error: "name and 8+ character password required" }, 400);
  const first=db.prepare("SELECT COUNT(*) n FROM users").get().n===0; if(!first && process.env.LEDGINK_ALLOW_REGISTER!=="1") return c.json({error:"registration closed"},403); try { db.prepare("INSERT INTO users(name, pass_hash, role) VALUES (?,?,?)").run(name, hashPassword(password), first?"admin":"owner"); }
  catch { const r=registerFails.get(ip)??{n:0,at:Date.now()}; if(Date.now()-r.at>=15*60*1000){r.n=0;} r.n++; r.at=Date.now(); if(registerFails.size>10000)registerFails.clear(); registerFails.set(ip,r); return c.json({ error: "user exists" }, 409); }
  return c.json({ ok: true });
});
const loginFails=new Map();
const DUMMY_HASH=hashPassword("dummy-password-for-timing");
const boundedText=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max&&![...v].some((ch)=>{const c=ch.codePointAt(0);return c<0x20||c===0x7f;});
const validDate=(v)=>{ if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false; const [y,m,d]=v.split("-").map(Number); if(m<1||m>12||d<1) return false; const leap=y%4===0&&(y%100!==0||y%400===0); return d<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1]; };
const validEnvelope=(e)=>{ if(!e||typeof e!=="object"||Array.isArray(e)) return false; const keys=Object.keys(e).sort().join(","); if(keys!=="cipher,iv,salt,v"||e.v!==1) return false; const b64=/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/; for(const [f,bytes] of [["salt",16],["iv",12]]){ if(typeof e[f]!=="string"||!b64.test(e[f])||Buffer.from(e[f],"base64").length!==bytes) return false; } return typeof e.cipher==="string"&&e.cipher.length>=24&&e.cipher.length<=6_700_000&&b64.test(e.cipher)&&Buffer.from(e.cipher,"base64").length>=17; };
function validateEntry(body){ if(!body||typeof body!=="object"||Array.isArray(body)) return "object body required"; if(body.id!==undefined&&!boundedText(body.id,200)) return "entry id invalid"; if(!validDate(body.date)) return "entry date must be a real YYYY-MM-DD date"; if(body.seq!==undefined&&(!Number.isSafeInteger(body.seq)||body.seq<1)) return "entry seq invalid"; const lines=body.lines; if(!Array.isArray(lines)||lines.length<2||lines.length>10000) return "entry needs 2+ lines"; let total=0n; for(const l of lines){ if(!l||typeof l!=="object"||Array.isArray(l)) return "line object required"; const amt=l.amountMinor; if(typeof amt==="string"&&/^-?\d{1,30}$/.test(amt)) total+=BigInt(amt); else if(typeof amt==="number"&&Number.isSafeInteger(amt)) total+=BigInt(amt); else return "line amountMinor must be integer minor units"; if(!boundedText(l.account,200)) return "line account required"; if(l.description!==undefined&&(typeof l.description!=="string"||l.description.length>1000)) return "line description too long"; if(l.taxCode!==undefined&&!boundedText(l.taxCode,32)) return "line taxCode invalid"; } if(total!==0n) return "entry must balance to zero"; if(body.hash!==undefined&&(typeof body.hash!=="string"||!/^[0-9a-f]{64}$/.test(body.hash))) return "entry hash must be sha256 hex"; if(body.prevHash!==undefined&&(typeof body.prevHash!=="string"||!/^[0-9a-f]{64}$/.test(body.prevHash))) return "entry prevHash must be sha256 hex"; return null; }
function validateDocument(body){ if(!body||typeof body!=="object"||Array.isArray(body)) return "object body required"; if(body.id!==undefined&&!boundedText(body.id,200)) return "document id invalid"; if(body.kind!==undefined&&!["invoice","bill","quote","po","so","credit"].includes(body.kind)) return "document kind invalid"; for(const f of ["number","contact"]){ if(body[f]!==undefined&&(typeof body[f]!=="string"||body[f].length>200)) return `document ${f} too long`; } for(const f of ["date","dueDate"]){ if(body[f]!==undefined&&body[f]!==""&&!validDate(body[f])) return `document ${f} must be a real YYYY-MM-DD date`; } if(body.lines!==undefined){ if(!Array.isArray(body.lines)||body.lines.length>10000) return "document lines invalid"; for(const l of body.lines){ if(!l||typeof l!=="object"||Array.isArray(l)) return "document line object required"; const amt=l.amountMinor; if(!(typeof amt==="string"&&/^-?\d{1,30}$/.test(amt))&&!(typeof amt==="number"&&Number.isSafeInteger(amt))) return "document line amountMinor must be integer minor units"; if(l.account!==undefined&&(typeof l.account!=="string"||l.account.length>200)) return "document line account too long"; if(l.description!==undefined&&(typeof l.description!=="string"||l.description.length>1000)) return "document line description too long"; } } if(body.paidMinor!==undefined&&!(typeof body.paidMinor==="string"&&/^-?\d{1,30}$/.test(body.paidMinor))&&!(typeof body.paidMinor==="number"&&Number.isSafeInteger(body.paidMinor))) return "document paidMinor must be integer minor units"; return null; }
function upsertDocument(id, stored, owner){ const r=db.prepare("INSERT INTO documents VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body WHERE documents.owner=excluded.owner").run(id, JSON.stringify(stored), owner); return r.changes>0; }
app.post("/api/auth/login", async (c) => {
  const ip=process.env.LEDGINK_TRUST_PROXY==="1"?(c.req.header("x-forwarded-for")?.split(",")[0]?.trim()??"local"):"local";
  const { name, password } = await readJson(c) ?? {};
  if(typeof name!=="string"||typeof password!=="string"||!name||password.length<8||password.length>256) return c.json({error:"name and 8+ character password required"},400);
  const key=ip;
  const rec=loginFails.get(key);
  if(rec&&rec.n>=10&&Date.now()-rec.at<15*60*1000) return c.json({error:"too many attempts"},429);
  const row = db.prepare("SELECT pass_hash, role FROM users WHERE name=?").get(name);
  if (!row) verifyPassword(password ?? "", DUMMY_HASH); if (!row || !verifyPassword(password ?? "", row.pass_hash)) { const r=loginFails.get(key)??{n:0,at:Date.now()}; if(Date.now()-r.at>=15*60*1000)r.n=0; r.n++; r.at=Date.now(); if(loginFails.size>10000)loginFails.clear(); loginFails.set(key,r); return c.json({ error: "invalid login" }, 401); } loginFails.delete(key);
  const token = randomUUID();
  db.prepare("INSERT INTO sessions VALUES (?,?,?,?)").run(hash(token), name, row.role ?? "owner", Date.now() + 30*24*60*60*1000);
  return c.json({ ok: true, token, role: row.role ?? "owner" });
});
app.post("/api/auth/role", async (c) => {
  const s=auth(c); if(!s||s.role!=="admin") return c.json({error:"admin login required"},403);
  const { name, role } = await readJson(c) ?? {};
  if(typeof name!=="string"||!["owner","viewer","admin"].includes(role)) return c.json({error:"name and role owner|viewer required"},400);
  const r=db.prepare("UPDATE users SET role=? WHERE name=?").run(role, name);
  if(!r.changes) return c.json({error:"user not found"},404);
  db.prepare("UPDATE sessions SET role=? WHERE name=?").run(role, name);
  return c.json({ ok: true, name, role });
});
app.post("/api/grants", async (c) => { const s=auth(c); if(!s||s.role==="viewer") return c.json({error:"owner login required"},403); const { viewer, room, days } = await readJson(c) ?? {}; if(!boundedText(viewer,64)||viewer===s.name||typeof room!=="string"||!/^[a-z0-9-]{1,64}$/i.test(room)||(days!==undefined&&(!Number.isSafeInteger(days)||days<1||days>365))) return c.json({error:"viewer, room and days 1-365 required"},400); db.prepare("INSERT INTO grants VALUES (?,?,?,?) ON CONFLICT(owner,viewer,room) DO UPDATE SET expires_at=excluded.expires_at").run(s.name, viewer, room, Date.now() + (days??30)*86400000); return c.json({ok:true}); });
app.delete("/api/grants/:viewer/:room", (c) => { const s=auth(c); if(!s) return c.json({error:"login required"},401); db.prepare("DELETE FROM grants WHERE owner=? AND viewer=? AND room=?").run(s.name, c.req.param("viewer"), c.req.param("room")); return c.json({ok:true}); });
app.post("/api/lock", async (c) => { const s=auth(c); if(!s||s.role==="viewer") return c.json({error:"owner login required"},403); const { lockDate } = await readJson(c) ?? {}; if(lockDate!==null && !validDate(lockDate)) return c.json({error:"lockDate must be a real YYYY-MM-DD date or null"},400); db.prepare("INSERT INTO locks VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET lock_date=excluded.lock_date").run(s.name, lockDate); return c.json({ok:true, lockDate}); });
app.post("/api/auth/logout", (c) => { const t=c.req.header("authorization")?.replace("Bearer ",""); if(t) db.prepare("DELETE FROM sessions WHERE token=?").run(hash(t)); return c.json({ok:true}); });
const plaintextApi = process.env.LEDGINK_PLAINTEXT_API === "1";
for (const table of plaintextApi ? ["entries", "documents"] : []) {
  app.get(`/api/${table}`, (c) => { const s=auth(c); if(!s) return c.json({error:"login required"},401); return c.json(storedRows(db.prepare(`SELECT body FROM ${table} WHERE owner=?`).all(s.name))); });
  app.post(`/api/${table}`, async (c) => {
    const token = c.req.header("authorization")?.replace("Bearer ", "");
    const session = auth(c);
    if (!session) return c.json({ error: "login required" }, 401);
    if (session.role === "viewer") return c.json({ error: "viewer cannot write" }, 403);
    const body = await readJson(c, 2_000_000); if(body===undefined) return c.json({error:"body too large"},413);
    if(!body||typeof body!=="object"||Array.isArray(body)) return c.json({error:"object body required"},400);
    if(table==="entries"){ const err=validateEntry(body); if(err) return c.json({error:err},400); const lock=db.prepare("SELECT lock_date FROM locks WHERE owner=?").get(session.name)?.lock_date; if(lock && typeof body.date==="string" && body.date<=lock) return c.json({error:"period locked"},403); const last=db.prepare("SELECT body FROM entries WHERE owner=? ORDER BY rowid DESC LIMIT 1").get(session.name); if(last && body.prevHash){ try{ const prev=JSON.parse(last.body); if(prev.hash && body.prevHash!==prev.hash) return c.json({error:"hash chain prevHash mismatch"},409); }catch{} } }
    if(table==="documents"){ const err=validateDocument(body); if(err) return c.json({error:err},400); }
    if(body.id!==undefined&&!boundedText(body.id,200)) return c.json({error:"id invalid"},400);
    const id = body.id ?? randomUUID();
    const stored = { ...body, id };
    if (table === "entries") {
      try{db.prepare("INSERT INTO entries VALUES (?,?,?,?)").run(id, JSON.stringify(stored), hash(JSON.stringify(stored)), session.name);}catch{return c.json({error:"entry exists, append-only"},409);}
    } else {
      if(!upsertDocument(id, stored, session.name)) return c.json({error:"document belongs to another owner"},409);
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
app.get("/api/backup", (c) => { const s=auth(c); if(!plaintextApi) return c.json({error:"plaintext API disabled; relay ciphertext only"},404); if(!s||s.role==="viewer") return c.json({error:"login required"},401); return c.json({entries: storedRows(db.prepare("SELECT body FROM entries WHERE owner=?").all(s.name)), documents: storedRows(db.prepare("SELECT body FROM documents WHERE owner=?").all(s.name))}); });
app.post("/api/restore", async (c) => {
  if(!plaintextApi) return c.json({error:"plaintext API disabled; relay ciphertext only"},404);
  const s=auth(c); if(!s||s.role==="viewer") return c.json({error:"login required"},401);
  const bundle = await readJson(c); if(bundle===undefined) return c.json({error:"body too large"},413);
  if(!bundle||typeof bundle!=="object"||!Array.isArray(bundle.entries??[])||!Array.isArray(bundle.documents??[])) return c.json({error:"bundle with entries/documents arrays required"},400);
  if((bundle.entries?.length??0)>100000||(bundle.documents?.length??0)>100000) return c.json({error:"bundle too large"},413);
  let skipped=0;
  for (const entry of bundle.entries ?? []) {
    if(validateEntry(entry)){skipped++;continue;}
    const id=boundedText(entry.id,200)?entry.id:randomUUID();
    try{db.prepare("INSERT INTO entries VALUES (?,?,?,?)").run(id, JSON.stringify({...entry,id}), hash(JSON.stringify({...entry,id})), s.name);}catch{skipped++;}
  }
  for (const doc of bundle.documents ?? []) {
    if(validateDocument(doc)){skipped++;continue;}
    const id=boundedText(doc.id,200)?doc.id:randomUUID();
    if(!upsertDocument(id, {...doc,id}, s.name)) skipped++;
  }
  return c.json({ ok: true, skipped });
});
// Self-hosted relay: encrypted blobs only, server never sees plaintext
// or passphrase. Envelope shape validated, content opaque.
const syncHits=new Map();
app.post("/api/sync/:room", async (c) => { const ip=process.env.LEDGINK_TRUST_PROXY==="1"?(c.req.header("x-forwarded-for")?.split(",")[0]?.trim()??"local"):"local"; const hit=syncHits.get(ip); if(hit&&hit.n>=60&&Date.now()-hit.at<60000) return c.json({error:"too many sync pushes"},429); syncHits.set(ip,{n:(hit&&Date.now()-hit.at<60000?hit.n:0)+1,at:hit&&Date.now()-hit.at<60000?hit.at:Date.now()});
  const s=auth(c);
  if(!s||s.role==="viewer") return c.json({error:"login required"},401);
  if(!/^[a-z0-9-]{1,64}$/i.test(c.req.param("room"))) return c.json({error:"bad room"},400);
  const envelope = await readJson(c); if(envelope===undefined) return c.json({error:"body too large"},413);
  if (!validEnvelope(envelope))
    return c.json({ error: "encrypted envelope required" }, 400);
  db.prepare("INSERT INTO sync_blobs(room, envelope, owner) VALUES (?,?,?)")
    .run(c.req.param("room"), JSON.stringify(envelope), s.name);
  db.prepare("DELETE FROM sync_blobs WHERE owner=? AND room=? AND seq NOT IN (SELECT seq FROM sync_blobs WHERE owner=? AND room=? ORDER BY seq DESC LIMIT 20)").run(s.name, c.req.param("room"), s.name, c.req.param("room"));
  return c.json({ ok: true }, 201);
});
app.get("/api/sync/:room", (c) => { const s=auth(c); if(!s) return c.json({error:"login required"},401);
  if(!/^[a-z0-9-]{1,64}$/i.test(c.req.param("room"))) return c.json({error:"bad room"},400);
  const sinceRaw=c.req.query("since"); const since = sinceRaw===undefined?0:Number(sinceRaw);
  if(!Number.isSafeInteger(since)||since<0) return c.json({error:"bad cursor"},400);
  let rows = db.prepare("SELECT seq, envelope FROM sync_blobs WHERE room=? AND owner=? AND seq>? ORDER BY seq")
    .all(c.req.param("room"), s.name, since);
  if (!rows.length) { const grant = db.prepare("SELECT owner FROM grants WHERE viewer=? AND room=? AND expires_at>?").get(s.name, c.req.param("room"), Date.now()); if (grant) rows = db.prepare("SELECT seq, envelope FROM sync_blobs WHERE room=? AND owner=? AND seq>? ORDER BY seq").all(c.req.param("room"), grant.owner, since); }
  const items = rows.map((row) => ({ seq: row.seq, envelope: storedJson(row.envelope) }))
    .filter((item) => item.envelope && validEnvelope(item.envelope));
  return c.req.query("since") === undefined
    ? c.json(items.map((item) => item.envelope))
    : c.json({ cursor: rows.at(-1)?.seq ?? since, items }); });
app.use("/*", serveStatic({ root: "./dist" }));
serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 8080) });
console.log("Ledgink Hono SQLite server listening");
