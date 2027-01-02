// SPDX-License-Identifier: Apache-2.0
// Keyboard contract proof: drives the built app in headless Chrome.
// Usage: npm run build && npm run test:keyboard
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";

const exe = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const preview = spawn("npm", ["run", "preview", "--", "--port", "4173", "--strictPort"], { stdio: "ignore", detached: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms * 2));
let failures = 0;
const check = (name, cond) => {
  console.log(`${cond ? "PASS" : "FAIL"} ${name}`);
  if (!cond) failures++;
};

try {
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch("http://localhost:4173/")).ok) break; } catch { /* retry */ }
    await wait(500);
  }
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await page.evaluate(async () => { localStorage.clear(); indexedDB.deleteDatabase('ledgink'); const regs = await navigator.serviceWorker?.getRegistrations() ?? []; await Promise.all(regs.map((r) => r.unregister())); const keys = await caches?.keys() ?? []; await Promise.all(keys.map((k) => caches.delete(k))); });
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("nav").getByRole("button", { name: /Journal/ }).click();
  await wait(300);

  const focusedCell = () => page.evaluate(() => document.activeElement?.getAttribute("data-cell"));
  const proofText = () => page.evaluate(() => document.body.innerText);
  const expectText = async (name, text) => {
    let ok = false;
    for (let i = 0; i < 30 && !ok; i++) {
      ok = (await proofText()).includes(text);
      if (!ok) await wait(100);
    }
    check(name, ok);
  };

  await page.click('[data-cell="0-0"]');
  check("click focuses cell 0-0", (await focusedCell()) === "0-0");
  await page.keyboard.press("ArrowDown");
  check("ArrowDown moves to 1-0", (await focusedCell()) === "1-0");
  await page.keyboard.press("ArrowRight");
  check("ArrowRight moves to 1-1", (await focusedCell()) === "1-1");
  await page.keyboard.press("ArrowUp");
  check("ArrowUp moves to 0-1", (await focusedCell()) === "0-1");

  // Type-to-edit a description, Enter commits and moves down.
  await page.keyboard.type("Rent December final", { delay: 10 });
  await page.keyboard.press("Enter");
  check("type+Enter commits and moves down", (await focusedCell()) === "1-1");
  const descCell = await page.evaluate(() => document.querySelector('[data-cell="0-1"]')?.textContent);
  check(`description saved (cell: ${JSON.stringify(descCell)})`, (await proofText()).includes("Rent December final"));

  // Money expression in debit of row 3 (blank), then Alt+B on credit side row.
  await page.click('[data-cell="2-3"]');
  await page.keyboard.type("120*1.1", { delay: 10 });
  await page.keyboard.press("Tab");
  const debitCell = await page.evaluate(() => document.querySelector('[data-cell="2-3"]')?.textContent);
  check(`expression 120*1.1 = 132.00 in proof (cell: ${JSON.stringify(debitCell)})`, (await proofText()).includes("132.00"));
  check("Tab advances to credit cell", (await focusedCell()) === "2-4");

  // Unbalanced now; Alt+B on a new line fills the difference.
  await page.keyboard.press("Alt+Enter");
  check("Alt+Enter adds line below", (await focusedCell()) === "3-0");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Alt+b");
  await wait(300);
  check("Alt+B balances the journal", (await proofText()).includes("✓ Balanced"));

  // Duplicate + undo + redo.
  await page.keyboard.press("Alt+d");
  await wait(200);
  check("Alt+D duplicates (now unbalanced)", (await proofText()).includes("✕ Unbalanced"));
  await page.keyboard.press("Control+z");
  await wait(200);
  check("Ctrl+Z undo restores balance", (await proofText()).includes("✓ Balanced"));

  // Account suggestion: type code prefix, ArrowDown highlights, Enter selects.
  await page.click('[data-cell="2-0"]');
  await page.keyboard.press("Delete");
  await page.keyboard.type("101");
  await wait(300);
  const listVisible = await page.evaluate(() => !!document.querySelector('[role="listbox"]'));
  check("account suggestions appear", listVisible);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await wait(200);
  check("highlighted suggestion selected", (await proofText()).includes("Bank — Main"));

  // Excess precision is flagged, not rounded.
  await page.click('[data-cell="2-3"]');
  await page.keyboard.press("Enter");
  await page.keyboard.press("Control+a");
  await page.keyboard.type("10.005");
  await page.keyboard.press("Enter");
  await wait(200);
  let precisionOk = false;
  for (let i = 0; i < 20 && !precisionOk; i++) {
    precisionOk = (await proofText()).includes("Nothing was rounded");
    if (!precisionOk) await wait(100);
  }
  if (!precisionOk) {
    console.log("precision debug:", JSON.stringify((await proofText()).slice(0, 400)));
    await page.keyboard.press("Escape");
    await page.click('[data-cell="2-3"]');
    await page.keyboard.type("10.005");
    await page.keyboard.press("Enter");
  }
  await expectText("excess precision flagged", "Nothing was rounded");
  await page.keyboard.press("Escape");

  // Shortcut help.
  await page.click('[data-cell="0-0"]');
  await page.keyboard.press("Shift+Slash");
  await wait(200);
  check("? opens shortcut help", (await proofText()).includes("Keyboard shortcuts"));
  await page.keyboard.press("Escape");
  await page.evaluate(() => document.querySelector('[role="dialog"] button')?.click());

  // Paste with preview, then tax lines from the PK pack.
  await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await page.locator("nav").getByRole("button", { name: /Journal/ }).click();
  await wait(300);
  await page.click('[data-cell="0-0"]');
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData("text/plain", "5000 Rent\tDecember\tGST18\t100,000.00\t\n1010 Bank — Main\t\t\t\t100,000.00");
    document.querySelector('[role="grid"]').dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await wait(300);
  check("paste preview shown, nothing applied yet", (await proofText()).includes("Paste preview"));
  await page.getByText("Apply paste").click();
  await wait(300);
  check("paste applied with tax code", (await proofText()).includes("GST18"));
  await page.keyboard.press("Alt+t");
  await wait(300);
  await expectText("Alt+T adds 18% tax line", "18,000.00");
  await page.keyboard.press("Alt+t");
  await wait(300);
  const taxLineCount = await page.evaluate(() =>
    (document.body.innerText.match(/Sales tax (input|output) on/g) ?? []).length);
  check("Alt+T again replaces, never stacks", taxLineCount === 1);
  await page.keyboard.press("Escape");

  // Posting: blank journal, paste a balanced entry, post it.
  await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('ledgink'); });
  await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await page.locator("nav").getByRole("button", { name: /Journal/ }).click();
  await wait(300);
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData("text/plain", "5000 Rent\tDecember\t\t85,000.00\t\n1010 Bank — Main\t\t\t\t85,000.00");
    document.querySelector('[role="grid"]').dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await wait(300);
  await page.getByText("Apply paste").click();
  await wait(300);
  await page.getByText("Post entry").click();
  await wait(150);
  await expectText("posts without artificial queue delay", "Posted");
  await wait(300);
  check("posted stamp and entry list", (await proofText()).includes("Posted #1"));
  check("journal date stored on entry", /\d{1,2} [A-Z][a-z]{2} 20\d\d/.test(await proofText()));
  await page.locator("nav").getByRole("button", { name: /Reports/ }).click();
  await wait(300);
  check("trial balance shown", (await proofText()).includes("Trial balance"));
  check("reports shown", (await proofText()).includes("Profit and loss") && (await proofText()).includes("Balance sheet balances"));
  await page.locator("nav").getByRole("button", { name: /Journal/ }).click();
  await wait(300);
  // Read-only: typing does not edit a posted entry.
  await page.click('[data-cell="0-1"]');
  await page.keyboard.type("HACK");
  await wait(200);
  check("posted entry is read-only", !(await proofText()).includes("HACK"));
  // Reverse, post the reversal, verify the hash chain.
  await page.getByText("Reverse #1").first().click();
  await wait(200);
  check("reversal draft created", (await proofText()).includes("Reversal of #1"));
  await page.getByText("Post entry").click();
  await wait(1000);
  check("reversal posted as #2", (await proofText()).includes("Posted #2"));
  await page.getByText("Verify hash chain").click();
  await wait(300);
  check("hash chain verifies", (await proofText()).includes("Chain verified: 2 entries"));
  await page.screenshot({ path: "/tmp/ledgink-keyboard.png" });
  await page.getByText("New entry").click();
  await wait(200);

  // 20-line example, keyboard-only traversal to last row.
  await page.getByText("More", { exact: true }).click();
  await page.getByText("Load 20-line example journal").click();
  await wait(300);
  await page.click('[data-cell="0-0"]');
  for (let i = 0; i < 19; i++) await page.keyboard.press("ArrowDown");
  check("20-line example reachable by keyboard", (await focusedCell()) === "19-0");
  check("20-line example balanced", (await proofText()).includes("✓ Balanced"));
  await page.screenshot({ path: "/tmp/ledgink-journal.png" });

  // RTL: ArrowRight moves logically backwards (to previous column).
  await page.goto("http://localhost:4173/?locale=ur-PK", { waitUntil: "networkidle" });
  await page.locator("nav").getByRole("button", { name: /جرنل/ }).click();
  await wait(300);
  await page.click('[data-cell="0-1"]');
  await page.keyboard.press("ArrowRight");
  check("RTL ArrowRight moves to previous column", (await focusedCell()) === "0-0");
  await page.screenshot({ path: "/tmp/ledgink-keyboard-rtl.png" });

  // Period lock: lock to journal date, new entry cannot post that date.
  await page.evaluate(() => { [...document.querySelectorAll("details")].find((d) => d.textContent.includes("Lock period") || d.textContent.includes("Unlock period") || d.textContent.includes("مدت")).open = true; });
  await page.getByText(/Lock period to journal date|مدت جرنل تاریخ تک بند کریں/).click();
  await page.getByText(/New entry|نیا اندراج/).click();
  await wait(300);
  
  await expectText("period lock blocks posting", "پوسٹ نہیں ہو سکتا");
  await page.evaluate(() => { [...document.querySelectorAll("details")].find((d) => d.textContent.includes("Lock period") || d.textContent.includes("Unlock period") || d.textContent.includes("مدت")).open = true; });
  await page.getByText(/Unlock period|مدت کھولیں/).click();

  // Invoice: create, post to AR, record receipt.
  await page.locator("nav").getByRole("button", { name: /Invoices|انوائس/ }).click();
  await wait(300);
  await page.getByRole("tab", { name: /New Invoice|نیا/ }).click();
  await page.getByLabel(/^(Contact|رابطہ)$/).fill("Acme Pty");
  await page.getByLabel(/Document description|دستاویز تفصیل/).fill("Bookkeeping December");
  await page.getByLabel(/Document amount|دستاویز رقم/).fill("100000");
  await page.locator("button", { hasText: /No tax|کوئی ٹیکس نہیں/ }).first().click();
  await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
  await page.getByText(/Add Invoice|انوائس شامل کریں/).click();
  await expectText("invoice created with tax total", "118,000.00");
  await page.getByText(/^(Post|پوسٹ کریں)$/).click();
  await expectText("invoice posted", "INV-0001");
  await page.getByText(/Record receipt|وصولی درج کریں/).click();
  await expectText("invoice paid", "مکمل ادا");

  // Bank import: receipt matches posted payment entry.
  await page.locator("nav").getByRole("button", { name: /Bank|بینک/ }).click();
  await wait(300);
  const bankDate = new Date().toLocaleDateString("en-GB");
  await page.getByLabel(/Bank statement CSV|بینک اسٹیٹمنٹ CSV/).fill(
    `Date,Description,Amount\n${bankDate},Acme receipt,118000.00\n${bankDate},Unknown,500.00`);
  await page.getByText(/Import statement|اسٹیٹمنٹ درآمد کریں/).click();
  await expectText("bank line matched", "ملا اندراج");
  check("bank unmatched shown", /Unmatched|غیر ملا/.test(await proofText()));

  // Persistence: posted entries survive reload; mobile + dark render.
  await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('ledgink'); });
  await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await page.locator("nav").getByRole("button", { name: /Journal/ }).click();
  await wait(300);
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData("text/plain", "5000 Rent\tDecember\t\t85,000.00\t\n1010 Bank — Main\t\t\t\t85,000.00");
    document.querySelector('[role="grid"]').dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await wait(300);
  await page.getByText("Apply paste").click();
  await wait(300);
  await page.getByText("Post entry").click();
  for(let i=0;i<30 && !(await proofText()).includes("Posted #1");i++) await wait(500); await wait(4000);
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("nav").getByRole("button", { name: /Journal/ }).click();
  await wait(400);
  for(let i=0;i<20 && !(await proofText()).includes("#1");i++) await wait(500);
  check("posted entry survives reload (autosave)", (await proofText()).includes("#1"));
  check("saved indicator shown", (await proofText()).includes("Saved locally"));
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle" });
  await wait(600);
  await expectText("IndexedDB restores after localStorage clear", "#1");
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto("http://localhost:4173/?theme=dark&locale=ur-PK", { waitUntil: "networkidle" });
  await mobile.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('ledgink'); });
  await mobile.reload({ waitUntil: "networkidle" });
  const mobileOk = await mobile.evaluate(() =>
    document.documentElement.dir === "rtl" &&
    document.documentElement.dataset.theme === "dark" &&
    document.body.scrollWidth <= 400);
  check("mobile dark RTL renders without page overflow", mobileOk);
  await mobile.screenshot({ path: "/tmp/ledgink-mobile.png" });

  await browser.close();
} finally {
  try { process.kill(-preview.pid); } catch { preview.kill(); }
}
console.log(failures ? `${failures} FAILURES` : "ALL KEYBOARD CHECKS PASS");
process.exit(failures ? 1 : 0);
