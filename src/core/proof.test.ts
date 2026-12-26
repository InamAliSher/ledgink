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
  const dup=await postEntry(entries,{id:"dup",idempotencyKey:"k999",date:"2026-12-23",currency:"PKR",lines:lines(1n)});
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
