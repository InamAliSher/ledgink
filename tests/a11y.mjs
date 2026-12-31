// SPDX-License-Identifier: Apache-2.0
// Accessibility audit with axe-core against the built app.
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";

const exe = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const preview = spawn("npm", ["run", "preview", "--", "--port", "4174", "--strictPort"], { stdio: "ignore", detached: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
try {
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch("http://localhost:4174/")).ok) break; } catch { /* retry */ }
    await wait(500);
  }
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
  for (const [name, url] of [
    ["journal light", "http://localhost:4174/"],
    ["journal dark rtl", "http://localhost:4174/?theme=dark&locale=ur-PK"],
    ["playground", "http://localhost:4174/#/playground"],
    ["reports 360", "http://localhost:4174/?demo=1#/reports"],
    ["accounts", "http://localhost:4174/?demo=1#/accounts"],
    ["bank 360 urdu", "http://localhost:4174/?demo=1&locale=ur-PK#/bank"],
  ]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, bypassCSP: true });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('ledgink'); });
    await page.reload({ waitUntil: "networkidle" });
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const results = await page.evaluate(async () =>
      window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } }));
    const serious = results.violations.filter((v) => ["serious", "critical"].includes(v.impact));
    console.log(`${name}: ${results.violations.length} violations, ${serious.length} serious/critical`);
    for (const v of serious) {
      failures++;
      console.log(`  FAIL ${v.id}: ${v.help} (${v.nodes.length} nodes)`);
      for (const n of v.nodes.slice(0, 3)) console.log(`    ${n.target.join(" ")}`);
    }
    await page.close();
  }
  await browser.close();
} finally {
  try { process.kill(-preview.pid); } catch { preview.kill(); }
}
console.log(failures ? `${failures} SERIOUS A11Y FAILURES` : "A11Y CLEAN (no serious/critical)");
process.exit(failures ? 1 : 0);
