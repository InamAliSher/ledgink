// SPDX-License-Identifier: Apache-2.0
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const exe = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const preview = spawn("npm", ["run", "preview", "--", "--port", "4173", "--strictPort"],
  { cwd: new URL("..", import.meta.url).pathname, stdio: "ignore", detached: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch("http://localhost:4173/")).ok) break; } catch {}
    await wait(500);
  }
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
  const shots = [
    ["light", "http://localhost:4173/", 1280, 800],
    ["dark", "http://localhost:4173/?theme=dark", 1280, 800],
    ["rtl", "http://localhost:4173/?locale=ur-PK", 1280, 800],
    ["mobile", "http://localhost:4173/", 390, 844],
    ["playground", "http://localhost:4173/#/playground", 1280, 800],
  ];
  for (const [name, url, w, h] of shots) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('ledgink'); });
    await page.reload({ waitUntil: "networkidle" });
    await wait(400);
    await page.screenshot({ path: `/tmp/audit-${name}.png` });
    await page.close();
  }
  const hashes = shots.map(([name]) => createHash("sha256").update(readFileSync(`/tmp/audit-${name}.png`)).digest("hex"));
  if (new Set(hashes).size !== hashes.length) throw new Error("duplicate screenshot hash: screens not distinct");
  console.log("screenshot hashes distinct:", hashes.length);
  // Keypress-to-paint: 50 arrow moves, measure focus change latency.
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto("http://localhost:4173/", { waitUntil: "networkidle" });
  await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('ledgink'); });
  await page.reload({ waitUntil: "networkidle" });
  await page.getByText("More", { exact: true }).click(); await page.getByText("Load 20-line example journal").click();
  await page.click('[data-cell="0-0"]');
  const timings = [];
  for (let i = 0; i < 19; i++) {
    const t0 = Date.now();
    await page.keyboard.press("ArrowDown");
    await page.waitForFunction(
      (r) => document.activeElement?.getAttribute("data-cell") === `${r}-0`, i + 1);
    timings.push(Date.now() - t0);
  }
  timings.sort((a, b) => a - b);
  console.log(`keypress focus latency ms: median ${timings[9]}, p95 ${timings[18]}, max ${timings[18]}`);
  // 100-line paste render time.
  const t0 = Date.now();
  await page.evaluate(() => {
    const rows = Array.from({ length: 100 }, (_, i) =>
      `${5000 + i} Account ${i}\tLine ${i}\t\t${i + 1}.00\t`).join("\n");
    const dt = new DataTransfer();
    dt.setData("text/plain", rows);
    document.querySelector('[role="grid"]').dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await page.getByText("Apply paste").click();
  await page.waitForFunction(() => document.querySelectorAll('[role="row"]').length >= 100);
  console.log(`100-line paste apply+render: ${Date.now() - t0}ms`);
  await browser.close();
} finally {
  try { process.kill(-preview.pid); } catch { preview.kill(); }
}
