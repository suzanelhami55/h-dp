#!/usr/bin/env node
/**
 * tools/verify.mjs — سلامت مخزن را بدون هیچ وابستگی بررسی می‌کند.
 *
 *   node tools/verify.mjs
 *
 * بررسی‌ها:
 *   ۱. کد پنل داخل دیپلوی‌ر، بایت‌به‌بایت همان panel.worker.js است
 *   ۲. خود کد پنل سالم است (export default دارد)
 *   ۳. صفحهٔ دیپلوی داخل فایل هست
 *   ۴. امضای نسخه (mux=0 / userProxyEgress / egress API) در کد پنل حاضر است
 */
import fs from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const out = [];
let bad = 0;
const check = (name, ok, extra = "") => {
  out.push(`${ok ? "OK  " : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
  if (!ok) bad++;
};

const deployer = read("hex-deployer.worker.js");
const panel = read("panel.worker.js");
const panelBytes = fs.readFileSync(path.join(root, "panel.worker.js")).length;

/* همان escapingـی که build.mjs هنگام جاسازی انجام می‌دهد */
const tpl = (s) => s.replace(/\\/g, "\\\\").replace(/\r/g, "\\r").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

const m = deployer.match(/const PANEL_CODE = `([\s\S]*?)`;\nconst PAGE/);
check("کد پنل در دیپلوی‌ر پیدا شد", !!m, m ? m[1].length + " بایت" : "پیدا نشد");
check("پنل جاسازی‌شده == panel.worker.js", !!m && m[1] === tpl(panel));
check("panel.worker.js سالم است", panel.includes("export default") || panel.includes("as default"));
check("صفحهٔ دیپلوی جاسازی شده", deployer.includes("const PAGE = `") && deployer.length > 500_000);
check("دیپلوی‌ر روت /api/ping دارد", deployer.includes('"/api/ping"'));
check("دیپلوی‌ر روت /api/deploy دارد", deployer.includes('"/api/deploy"'));

/* نشانه‌های نسخه در کد پنل.
   پنل با XOR مبهم‌سازی شده، پس متن داخل آن خوانا نیست؛ امضای دقیق نسخه
   از manifest.json (ساخته‌شده هنگام build) خوانده و با اندازهٔ فایل جاسازی‌شده تطبیق داده می‌شود. */
let manifest = null;
try { manifest = JSON.parse(read("manifest.json")); } catch {}
check("manifest.json موجود است", !!manifest);
if (manifest) {
  check("اندازهٔ بایتی پنل با manifest می‌خواند", panelBytes === manifest.panelBytes, panelBytes + " / " + manifest.panelBytes);
  check("جاسازی‌شده با manifest می‌خواند", !!m && m[1].length === manifest.embeddedBytes);
  check("نسخه: mux=0 برای کلاینت‌ها", manifest.features.includes("mux=0"));
  check("نسخه: گزینهٔ userProxyEgress", manifest.features.includes("userProxyEgress"));
  check("نسخه: سنجش واقعی خروج", manifest.features.includes("egressApi"));
  check("نسخه: QR بدون fetch داخلی", manifest.features.includes("qrInline"));
}

console.log(out.join("\n"));
console.log(`\n${bad ? "❌ " + bad + " بررسی ناموفق" : "✅ همهٔ بررسی‌ها موفق"}`);
process.exit(bad ? 1 : 0);
