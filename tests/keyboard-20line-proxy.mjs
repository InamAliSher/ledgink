// Automated proxy for issue #2 (bookkeeper 20-line keyboard timing).
// Owner waived the human run 31 Dec 2026; this is NOT a human timing.
// Keyboard only: no mouse, no paste. Types a balanced 20-line journal
// (10 debit expense lines, 10 matching bank credits, total 68,750.00),
// posts with Ctrl+Enter, 3 fresh runs. Typing delay 30ms/char.
// Usage: npm run build && npm run test:keyboard20
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";

const exe = process.env.CHROME_PATH ?? `${process.env.HOME}/workspace/.cft/chrome-linux64/chrome`;
const preview = spawn("npm", ["run", "preview", "--", "--port", "4179", "--strictPort"], { stdio: "ignore", detached: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const DEBITS = [
  ["5000 Rent", "Rent"], ["5100 Salaries", "Salaries"], ["5200 Utilities", "Utilities"],
  ["5300 Bank fees", "Bank fees"], ["5150 Cost of goods sold", "COGS"],
  ["5700 Travel and mileage", "Travel"], ["5600 Interest expense", "Interest"],
  ["5500 Depreciation", "Depreciation"], ["1200 Inventory", "Inventory"],
  ["1500 Fixed assets", "Equipment"],
];
let failures = 0;

try {
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch("http://localhost:4179/")).ok) break; } catch { /* retry */ }
    await wait(500);
  }
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
  for (let run = 1; run <= (process.env.RUNS ?? 3); run++) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    await page.goto("http://localhost:4179/#/journal", { waitUntil: "networkidle" });
    await page.evaluate(async () => { localStorage.clear(); indexedDB.deleteDatabase("ledgink"); });
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForSelector('[data-cell="0-0"]');

    const t0 = Date.now();
    // Keyboard only from here: Tab until the grid's first cell is focused.
    let tabs = 0;
    for (; tabs < 80; tabs++) {
      const cell = await page.evaluate(() => document.activeElement?.getAttribute("data-cell"));
      if (cell === "0-0") break;
      await page.keyboard.press("Tab");
    }
    const type = (s) => page.keyboard.type(s, { delay: 30 });
    for (let i = 0; i < 10; i++) {
      const amount = String((i + 1) * 1250);
      // Debit line: account, description, skip tax, debit amount.
      await type(DEBITS[i][0]); await page.keyboard.press("Tab");
      await type(`${DEBITS[i][1]} Dec`); await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await type(amount); await page.keyboard.press("Tab"); // to credit
      await page.keyboard.press("Alt+Enter"); // new line below, focus account
      // Credit line: bank, description, skip tax + debit, credit amount.
      await type("1010 Bank — Main"); await page.keyboard.press("Tab");
      await type(`Pay ${DEBITS[i][1]}`); await page.keyboard.press("Tab");
      await page.keyboard.press("Tab"); // tax, empty
      await page.keyboard.press("Tab"); // debit, empty
      await type(amount);
      if (i < 9) await page.keyboard.press("Alt+Enter"); // new line below
    }
    await page.keyboard.press("Enter"); // commit last credit
    const bodyBefore = await page.evaluate(() => document.body.innerText);
    const balanced = bodyBefore.includes("✓ Balanced") && bodyBefore.includes("68,750.00");
    await page.keyboard.press("Control+Enter"); // commit + post, keyboard only
    let posted = false;
    for (let i = 0; i < 40 && !posted; i++) {
      posted = /Posted #\d+/.test(await page.evaluate(() => document.body.innerText));
      if (!posted) await wait(250);
    }
    const secs = (Date.now() - t0) / 1000;
    const body = await page.evaluate(() => document.body.innerText);
    const linesPresent = DEBITS.every(([a]) => body.includes(a.split(" ").slice(1).join(" ")));
    const ok = balanced && posted && linesPresent;
    if (!ok) failures++;
    console.log(`run ${run}: ${secs.toFixed(1)}s tabs-to-grid=${tabs} balanced=${balanced} posted=${posted} all-accounts=${linesPresent} ${ok ? "PASS" : "FAIL"}`);
    await ctx.close();
  }
  await browser.close();
} finally {
  try { process.kill(-preview.pid); } catch { preview.kill(); }
}
console.log(failures ? `${failures} FAILURES` : "ALL 20-LINE PROXY RUNS PASS (automated proxy, not a human timing)");
process.exit(failures ? 1 : 0);
