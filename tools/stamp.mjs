#!/usr/bin/env node
/**
 * tools/stamp.mjs — manifest.json را از روی فایل‌های واقعی می‌سازد.
 * (بعد از هر بار عوض شدن panel.worker.js اجرا کنید)
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const panel = fs.readFileSync(path.join(root, "panel.worker.js"));
const deployer = fs.readFileSync(path.join(root, "hex-deployer.worker.js"), "utf8");
const m = deployer.match(/const PANEL_CODE = `([\s\S]*?)`;\nconst PAGE/);

const sha = (b) => crypto.createHash("sha256").update(b).digest("hex").slice(0, 16);
const ver = (panel.toString("utf8").match(/HEX Panel · v([\d.]+)/) || [])[1] || "5.3.0";

const manifest = {
  name: "HEX Panel",
  version: ver,
  builtAt: new Date().toISOString(),
  panelBytes: panel.length,
  panelSha256_16: sha(panel),
  embeddedBytes: m ? m[1].length : 0,
  features: ["mux=0", "userProxyEgress", "egressApi", "qrInline", "safeNode"],
  deployerBytes: deployer.length,
  deployerSha256_16: sha(deployer),
};
fs.writeFileSync(path.join(root, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log("manifest.json →", JSON.stringify(manifest));
