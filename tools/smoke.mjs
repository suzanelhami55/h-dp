#!/usr/bin/env node
/**
 * tools/smoke.mjs — دیپلوی‌ر را در یک محیط Workers واقعی (miniflare) بالا می‌آورد.
 * نیاز به نصب: npm i -D miniflare@3
 *
 *   node tools/smoke.mjs
 */
import { Miniflare } from "miniflare";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const mf = new Miniflare({
  modules: true,
  scriptPath: path.join(root, "hex-deployer.worker.js"),
  compatibilityDate: "2024-09-23",
  compatibilityFlags: ["nodejs_compat"],
});
let bad = 0;
const check = (n, ok, x = "") => { console.log(`${ok ? "OK  " : "FAIL"}  ${n}${x ? "  — " + x : ""}`); if (!ok) bad++; };

const ping = await mf.dispatchFetch("http://x/api/ping");
const j = await ping.json().catch(() => null);
check("GET /api/ping = 200", ping.status === 200, String(ping.status));
check("پاسخ ping شامل اندازهٔ پنل است", !!(j && j.size > 500_000), j ? String(j.size) : "—");

const page = await mf.dispatchFetch("http://x/");
const html = await page.text();
check("GET / صفحهٔ دیپلوی را می‌دهد", page.status === 200 && html.includes("<html"), html.length + "B");
check("صفحه RTL/فارسی است", html.includes('dir="rtl"'));

const opt = await mf.dispatchFetch("http://x/api/deploy", { method: "OPTIONS" });
check("preflight CORS پاسخ دارد", opt.status === 204, String(opt.status));

const badReq = await mf.dispatchFetch("http://x/api/deploy", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
check("درخواست ناقص → خطای تمیز (نه 500)", badReq.status >= 400 && badReq.status < 500, String(badReq.status));

await mf.dispose();
console.log(bad ? `\n❌ ${bad} ناموفق` : "\n✅ همه موفق");
process.exitCode = bad ? 1 : 0;

// Startup-test the actual panel too: string-eval loaders pass deployer tests
// but fail here under Workers' code-generation restrictions.
const panelMf = new Miniflare({
  modules: true,
  scriptPath: path.join(root, "panel.worker.js"),
  compatibilityDate: "2024-09-23",
  compatibilityFlags: ["nodejs_compat"],
  d1Databases: { D1: "hex-smoke-db" },
});
try {
  const health = await panelMf.dispatchFetch("https://panel.test/api/health");
  const data = await health.json();
  if (health.status !== 200 || data.ok !== true) throw new Error(JSON.stringify(data));
  console.log("OK    panel /api/health = 200, ok:true");
} finally {
  await panelMf.dispose();
}
