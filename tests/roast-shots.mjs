import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { createHash } from "node:crypto"; import { readFileSync } from "node:fs";
const exe=process.env.CHROME_PATH ?? `${process.env.HOME}/workspace/.cft/chrome-linux64/chrome`;
const preview=spawn("npm",["run","preview","--","--port","4175","--strictPort"],{cwd:`${process.env.HOME}/workspace/ledgink`,stdio:"ignore",detached:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try{
 for(let i=0;i<30;i++){try{if((await fetch("http://localhost:4175/")).ok)break}catch{} await wait(500)}
 const browser=await chromium.launch({executablePath:exe,args:["--no-sandbox"]});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 await page.goto("http://localhost:4175/?demo=1#/dashboard",{waitUntil:"networkidle"});
 await page.evaluate(()=>{localStorage.clear();indexedDB.deleteDatabase('ledgink')});
 await page.reload({waitUntil:"networkidle"}); await wait(600);
 const seed=page.getByText("Load demo data",{exact:false}).first();
 if(await seed.count()){await seed.click().catch(()=>{}); await wait(800)}
 const screens=["dashboard","journal","invoices","bank","reports"];
 const hashes=[];
 for(const s of screens){
  await page.goto(`http://localhost:4175/?demo=1#/${s}`,{waitUntil:"networkidle"}); await wait(700);
  const path=`${process.env.HOME}/workspace/your_files/ledgink-roast-${s}.png`;
  await page.screenshot({path});
  const h=createHash("sha256").update(readFileSync(path)).digest("hex"); hashes.push(h);
  console.log(s,h.slice(0,12), (await page.locator("body").innerText()).slice(0,60).replace(/\n/g," | "));
 }
 if(new Set(hashes).size!==hashes.length) throw new Error("duplicate screenshot hash");
 console.log("DISTINCT",hashes.length);
 await browser.close();
}finally{try{process.kill(-preview.pid)}catch{preview.kill()}}
