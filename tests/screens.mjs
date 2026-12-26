import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
const exe=`${process.env.HOME}/workspace/.cft/chrome-linux64/chrome`;
const preview=spawn("npm",["run","preview","--","--port","4177","--strictPort"],{cwd:`${process.env.HOME}/workspace/ledgink`,stdio:"ignore",detached:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
try{
 for(let i=0;i<30;i++){try{if((await fetch("http://localhost:4177/")).ok)break}catch{} await wait(500)}
 const browser=await chromium.launch({executablePath:exe,args:["--no-sandbox"]});
 const page=await browser.newPage({viewport:{width:1280,height:800}});
 const errors=[]; page.on("pageerror",e=>errors.push(e.message));
 const screens=["dashboard","journal","invoices","orders","contacts","bills","bank","inventory","payroll","assets","reports","tax","settings"];
 for(const s of screens){
  await page.goto(`http://localhost:4177/?demo=1#/${s}`,{waitUntil:"networkidle"}); await wait(500);
  const text=await page.locator("body").innerText();
  if(text.includes("Something broke")) throw new Error(`screen ${s} crashed`);
  console.log("OK",s);
 }
 if(errors.length) throw new Error(errors.join("; "));
 console.log("ALL SCREENS PASS",screens.length);
 await browser.close();
}finally{try{process.kill(-preview.pid)}catch{preview.kill()}}
