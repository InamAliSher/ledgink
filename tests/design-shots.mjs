import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
const exe = process.env.CHROME_PATH ?? `${process.env.HOME}/workspace/.cft/chrome-linux64/chrome`;
const out = `${process.env.HOME}/workspace/your_files`;
const preview = spawn("npm", ["run", "preview", "--", "--port", "4178", "--strictPort"], {
  cwd: `${process.env.HOME}/workspace/ledgink`, stdio: "ignore", detached: true,
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (let i = 0; i < 30; i++) {
    try { if ((await fetch("http://localhost:4178/")).ok) break; } catch {}
    await wait(500);
  }
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const hashes = new Set();
  for (const theme of ["light", "dark"]) {
    for (const screen of ["dashboard", "journal", "bank", "reports"]) {
      await page.goto(`http://localhost:4178/?demo=1&theme=${theme}#/${screen}`, { waitUntil: "networkidle" });
      await wait(600);
      const actual = await page.evaluate(() => document.documentElement.dataset.theme);
      if (actual !== theme) throw new Error(`${screen} theme ${actual}, expected ${theme}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 1) throw new Error(`${theme} ${screen} overflow ${overflow}px`);
      const file = `${out}/ledgink-${theme}-${screen}.png`;
      await page.screenshot({ path: file });
      const hash = createHash("sha256").update(await readFile(file)).digest("hex");
      if (hashes.has(hash)) throw new Error(`duplicate design screenshot ${theme} ${screen}`);
      hashes.add(hash);
      console.log("OK", theme, screen, file);
    }
  }
  console.log("ALL DESIGN SHOTS PASS", hashes.size);
  await browser.close();
} finally {
  try { process.kill(-preview.pid); } catch { preview.kill(); }
}
