// SPDX-License-Identifier: Apache-2.0
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
const exe=process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const preview=spawn("npm",["run","preview","--","--port","4177","--strictPort"],{cwd:new URL("..", import.meta.url).pathname,stdio:"ignore",detached:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try{
 for(let i=0;i<30;i++){try{if((await fetch("http://localhost:4177/")).ok)break}catch{} await wait(500)}
 const browser=await chromium.launch({executablePath:exe,args:["--no-sandbox"]});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[]; page.on("pageerror",e=>errors.push(e.message));
 const screens=["dashboard","journal","invoices","orders","contacts","bills","bank","inventory","payroll","assets","reports","tax","settings","accounts"];
 const seeded={dashboard:"535,000.00",invoices:"INV-0001",contacts:"Acme Design Co",bills:"BILL-0001",bank:"Unmatched bank fee",inventory:"87,500.00",reports:"Balance sheet balances",tax:"18,000.00"};
 for(const s of screens){
  await page.goto(`http://localhost:4177/?demo=1#/${s}`,{waitUntil:"networkidle"}); for(let i=0;i<20;i++){await wait(500); const t=await page.locator("body").innerText(); if((!seeded[s]||t.includes(seeded[s]))&&!t.includes("Loading…")) break;}
  const text=await page.locator("body").innerText();
  if(text.includes("Loading…")) throw new Error(`screen ${s} stuck on Loading`);
  if(text.includes("Something broke")) throw new Error(`screen ${s} crashed`);
  if(seeded[s] && !text.includes(seeded[s])) throw new Error(`screen ${s} missing seeded ${seeded[s]}`);
  console.log("OK",s);
 }
 await page.goto("http://localhost:4177/?demo=1#/dashboard",{waitUntil:"networkidle"}); await wait(600);
 const clipped=await page.evaluate(()=>[...document.querySelectorAll("td[title]")]
   .filter(td=>td.scrollWidth>td.clientWidth+1).map(td=>td.title));
 if(clipped.length) throw new Error(`dashboard description clipped at desktop width: ${clipped.join(", ")}`);
 console.log("OK dashboard descriptions unclipped");
 const chart=await page.evaluate(()=>{const plot=document.querySelector("[data-cash-plot]");const bars=[...document.querySelectorAll("[data-cash-bar]")].map(b=>b.getBoundingClientRect().height);return{plot:plot?plot.getBoundingClientRect().height:0,bars};});
 if(chart.plot<140) throw new Error(`cash chart plot too short ${chart.plot}px`);
 if(chart.bars.length<2||Math.min(...chart.bars)<8) throw new Error(`cash chart bars unreadable ${chart.bars.join(",")}`);
 const ratio=Math.max(...chart.bars)/Math.min(...chart.bars);
 if(ratio<2) throw new Error(`cash chart bars not proportional ratio ${ratio}`);
 console.log("OK cash chart tall proportional",chart.plot,chart.bars.map(h=>Math.round(h)).join("/"));
 await page.setViewportSize({width:360,height:800});
 for(const s of screens){
  await page.goto(`http://localhost:4177/?demo=1#/${s}`,{waitUntil:"networkidle"}); await wait(350);
  const mobileText=await page.locator("body").innerText();
  if(mobileText.includes("Loading…")) throw new Error(`screen ${s} mobile stuck on Loading`);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
  if(overflow>1) throw new Error(`screen ${s} mobile overflow ${overflow}px`);
  console.log("OK mobile",s);
 }
 await page.goto("http://localhost:4177/?demo=1#/settings",{waitUntil:"networkidle"}); await wait(600);
 const reach=await page.evaluate(async()=>{
   const els=[...document.querySelectorAll("main button, main input, main select, main a[href]")].filter(e=>{
     const r=e.getBoundingClientRect(),cs=getComputedStyle(e);
     return r.width>2&&r.height>2&&cs.visibility!=="hidden"&&cs.display!=="none"&&!e.closest("[hidden]")&&!e.closest("details:not([open])");
   });
   const bad=[];
   for(const e of els){
     e.scrollIntoView({block:"center"}); await new Promise(r=>setTimeout(r,20));
     const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
     if(r.left<-1||r.right>361||!(hit===e||e.contains(hit)||hit?.contains(e)))
       bad.push((e.getAttribute("aria-label")||e.textContent||e.tagName).trim().slice(0,40));
   }
   return {count:els.length,bad};
 });
 if(reach.bad.length) throw new Error(`mobile settings unreachable: ${reach.bad.join(", ")}`);
 console.log("OK mobile settings reachability",reach.count);
 if(errors.length) throw new Error(errors.join("; "));
 console.log("ALL SCREENS PASS",screens.length);
 await browser.close();
}finally{try{process.kill(-preview.pid)}catch{preview.kill()}}
