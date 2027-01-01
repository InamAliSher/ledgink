// SPDX-License-Identifier: Apache-2.0
// Real user flow: demo books, create invoice draft, post it, see it listed.
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
const exe = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const preview = spawn("npm", ["run", "preview", "--", "--port", "4179", "--strictPort"], { stdio: "ignore", detached: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (let i = 0; i < 30; i++) { try { if ((await fetch("http://localhost:4179/")).ok) break; } catch {} await wait(500); }
  const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto("http://localhost:4179/?demo=1#/dashboard", { waitUntil: "networkidle" });
  await wait(1500);
  const dashboard = await page.locator("body").innerText();
  if (dashboard.includes("Loading…")) throw new Error("dashboard stuck on Loading");
  if (!dashboard.includes("Cashflow forecast")) throw new Error("dashboard cashflow panel missing");
  if (!dashboard.includes("Invoice reminders")) throw new Error("dashboard reminders panel missing");
  await page.goto("http://localhost:4179/?demo=1#/invoices", { waitUntil: "networkidle" });
  await wait(1500);
  const before = await page.locator("body").innerText();
  if (!before.includes("INV-0001")) throw new Error("demo invoice missing");
  await page.getByRole("tab", { name: /New invoice/ }).click();
  await page.getByLabel("Contact", { exact: true }).first().fill("Flow Test Co");
  await page.getByLabel("Document description").fill("Consulting");
  await page.getByLabel("Document amount").fill("1000");
  await page.getByRole("button", { name: /Add invoice/ }).click();
  await wait(800);
  const after = await page.locator("body").innerText();
  if (!after.includes("Flow Test Co")) throw new Error("created invoice not listed");
  await page.goto("http://localhost:4179/?demo=1#/reports", { waitUntil: "networkidle" });
  await wait(800);
  const reports = await page.locator("body").innerText();
  if (!reports.includes("Tax summary")) throw new Error("reports tax summary missing");
  await browser.close();
  console.log("E2E FLOW PASS dashboard panels + invoice create + reports");
} finally {
  try { process.kill(-preview.pid); } catch { preview.kill(); }
}
