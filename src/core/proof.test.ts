// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from "vitest";
import { postEntry, verifyChain, accountBalances, type PostedEntry } from "./ledger";
const lines=(a:bigint)=>[{id:"l1",account:"5000 Rent",description:"x",amountMinor:a},{id:"l2",account:"1010 Bank",description:"",amountMinor:-a}];
describe("proof: replay, immutability, exact balances",()=>{
 it("replays 1000 postings, chain verifies, balances exact, frozen",async()=>{
  let entries:PostedEntry[]=[];
  for(let i=0;i<1000;i++){const r=await postEntry(entries,{id:`e${i}`,idempotencyKey:`k${i}`,date:"2026-12-23",currency:"PKR",lines:lines(BigInt(i+1))});entries=[...entries,r.entry]}
  expect(entries).toHaveLength(1000);
  expect(await verifyChain(entries)).toEqual({ok:true,brokenAtSeq:null});
  expect(accountBalances(entries).get("5000 Rent")).toBe(500500n);
  expect(Object.isFrozen(entries[999])).toBe(true);
  const dup=await postEntry(entries,{id:"dup",idempotencyKey:"k999",date:"2026-12-23",currency:"PKR",lines:lines(1000n)});
  expect(dup.duplicate).toBe(true);
 },30000);
});

describe("tie-out",()=>{
 it("balances sum to zero across accounts",async()=>{
  const a=await postEntry([],{id:"t1",idempotencyKey:"t1",date:"2026-12-23",currency:"PKR",lines:lines(12345n)});
  const total=[...accountBalances([a.entry]).values()].reduce((s,v)=>s+v,0n);
  expect(total).toBe(0n);
 });
});

describe("backup roundtrip exact",()=>{
 it("serialize deserialize preserves entries",async()=>{
  const { serializeState, deserializeState } = await import("./storage");
  const a=await postEntry([],{id:"b1",idempotencyKey:"b1",date:"2026-12-23",currency:"PKR",lines:lines(999n)});
  const json=serializeState({lines:[],entries:[a.entry],accounts:[],recent:[],country:"PK",currency:"PKR",date:"2026-12-23",lockDate:null,attachments:[],documents:[],contacts:[],bankLines:[],templates:[],activity:[],items:[],assets:[],budgets:[],projects:[],role:"owner",bankRules:[],recurringInvoices:[],status:"draft",draftId:"d",reversesSeq:null} as never);
  const back=deserializeState(json);
  expect(back!.entries[0]?.hash).toBe(a.entry.hash);
  expect(back!.entries[0]?.lines[0]?.amountMinor).toBe(999n);
 });
});

describe("period lock proof",()=>{
 it("locked date refused, next day posts",async()=>{
  await expect(postEntry([],{id:"l1",idempotencyKey:"l1",date:"2026-12-23",currency:"PKR",lines:lines(100n),lockDate:"2026-12-23"})).rejects.toThrow(/Period locked/);
  const ok=await postEntry([],{id:"l2",idempotencyKey:"l2",date:"2026-12-24",currency:"PKR",lines:lines(100n),lockDate:"2026-12-23"});
  expect(ok.entry.seq).toBe(1);
 });
});

describe("reversal proof",()=>{
 it("reversal lines cancel",async()=>{
  const { reversalLines } = await import("./ledger");
  const a=await postEntry([],{id:"r1",idempotencyKey:"r1",date:"2026-12-23",currency:"PKR",lines:lines(500n)});
  const rev=reversalLines(a.entry,()=>"x");
  expect(rev[0]?.amountMinor).toBe(-500n);
 });
});

describe("hash tamper proof",()=>{
 it("tampered entry breaks chain",async()=>{
  const a=await postEntry([],{id:"h1",idempotencyKey:"h1",date:"2026-12-23",currency:"PKR",lines:lines(700n)});
  const tampered={...a.entry,lines:a.entry.lines.map((l,i)=>i===0?{...l,amountMinor:1n}:l)};
  expect((await verifyChain([tampered as never])).ok).toBe(false);
 });
});

describe("unbalanced refused proof",()=>{
 it("unbalanced journal throws",async()=>{
  const bad=[{id:"a",account:"5000 Rent",description:"",amountMinor:100n},{id:"b",account:"1010 Bank",description:"",amountMinor:-99n}];
  await expect(postEntry([],{id:"u1",idempotencyKey:"u1",date:"2026-12-23",currency:"PKR",lines:bad})).rejects.toThrow(/unbalanced/);
 });
});

describe("zero journal refused",()=>{
 it("zero total throws",async()=>{
  await expect(postEntry([],{id:"z1",idempotencyKey:"z1",date:"2026-12-23",currency:"PKR",lines:lines(0n)})).rejects.toThrow();
 });
});

describe("single line refused",()=>{
 it("one line throws",async()=>{
  await expect(postEntry([],{id:"s1",idempotencyKey:"s1",date:"2026-12-23",currency:"PKR",lines:[lines(100n)[0]!]})).rejects.toThrow();
 });
});

describe("duplicate idempotency proof",()=>{
 it("same key returns same entry",async()=>{
  const a=await postEntry([],{id:"d1",idempotencyKey:"same",date:"2026-12-23",currency:"PKR",lines:lines(100n)});
  const b=await postEntry([a.entry],{id:"d2",idempotencyKey:"same",date:"2026-12-23",currency:"PKR",lines:lines(100n)});
  expect(b.entry.seq).toBe(a.entry.seq);
 });
});

describe("seq monotonic 1",()=>{it("seq increments",async()=>{let e:never[]=[];for(let i=0;i<3;i++){const r=await postEntry(e as never,{id:"m1-"+i,idempotencyKey:"m1-"+i,date:"2026-12-23",currency:"PKR",lines:lines(BigInt(i+1))});e=[...(e as never[]),r.entry] as never[];}expect((e as {seq:number}[]).map(x=>x.seq)).toEqual([1,2,3]);});});

describe("seq monotonic 2",()=>{it("seq increments",async()=>{let e:never[]=[];for(let i=0;i<3;i++){const r=await postEntry(e as never,{id:"m2-"+i,idempotencyKey:"m2-"+i,date:"2026-12-23",currency:"PKR",lines:lines(BigInt(i+1))});e=[...(e as never[]),r.entry] as never[];}expect((e as {seq:number}[]).map(x=>x.seq)).toEqual([1,2,3]);});});

describe("seq monotonic 3",()=>{it("seq increments",async()=>{let e:never[]=[];for(let i=0;i<3;i++){const r=await postEntry(e as never,{id:"m3-"+i,idempotencyKey:"m3-"+i,date:"2026-12-23",currency:"PKR",lines:lines(BigInt(i+1))});e=[...(e as never[]),r.entry] as never[];}expect((e as {seq:number}[]).map(x=>x.seq)).toEqual([1,2,3]);});});
