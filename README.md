> **اصلاح مهم:** ابتدا [راهنمای اصلاح دیپلویر و محدودیت مسیر کاربران](UPDATE-fa.md) را بخوانید. نسخهٔ فعلی سورس سالم را مستقر می‌کند و مسیر کاربران direct-first است، نه خروج اجباری همهٔ ترافیک از Proxy IP.

# HEX Panel — دیپلوی روی Cloudflare Workers از طریق گیت‌هاب

این مخزن یک کار می‌کند: **دیپلوی‌ر** را روی Cloudflare Workers بالا می‌آورد. دیپلوی‌ر صفحه‌ای دارد که با گرفتن یک API Token، خودش پنل + دیتابیس D1 را می‌سازد.

> کد کامل پنل (نسخهٔ ۵.۳.۰ با رفع QR، گرهٔ Safe، `mux=0`، گزینهٔ Proxy IP کاربر و سنجش واقعی خروج) **از قبل داخل `hex-deployer.worker.js` جاسازی شده است**. نیازی به build یا فایل اضافی نیست.

---

## فایل‌ها

| فایل | نقش | حجم |
|---|---|---|
| `hex-deployer.worker.js` | ورکر دیپلوی‌ر + کد کامل پنل درون آن | ۱٫۲۸ MB |
| `panel.worker.js` | همان کد پنل به‌صورت جدا (برای آپلود دستی یا مقایسه) | ۱٫۱۹ MB |
| `wrangler.toml` | تنظیمات استقرار (نام، ورودی، تاریخ سازگاری) | — |
| `manifest.json` | نسخه، اندازه و اثر انگشت SHA-256 فایل‌ها | — |
| `index.html` | صفحهٔ دیپلوی به‌صورت مستقل (اختیاری، مثلاً GitHub Pages) | ۳۰ KB |
| `tools/verify.mjs` | بررسی سلامت مخزن بدون هیچ وابستگی | — |
| `tools/smoke.mjs` | اجرای واقعی ورکر در miniflare | — |
| `tools/stamp.mjs` | بازسازی `manifest.json` بعد از تغییر فایل‌ها | — |
| `.github/workflows/verify-build.yml` | اجرای خودکار بررسی‌ها روی هر push | — |

---

## راه‌اندازی (۵ دقیقه)

### گام ۱ — مخزن را در گیت‌هاب بگذارید

محتوای این پوشه را در **ریشهٔ** یک مخزن جدید بریزید (نه داخل زیرپوشه) و push کنید:

```bash
git init
git add .
git commit -m "HEX deployer"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

### گام ۲ — در کلادفلر به گیت‌هاب وصل کنید

1. **Cloudflare Dashboard → Workers & Pages → Create**
2. تب **Workers** ← **Connect to Git** (تب Pages را نزنید)
3. مخزن را انتخاب کنید
4. تنظیمات:

   | فیلد | مقدار |
   |---|---|
   | Project name | `hex-deployer` (باید با `name` در `wrangler.toml` یکی باشد) |
   | Production branch | `main` |
   | Framework preset | `None` |
   | Build command | **خالی** |
   | Deploy command | `npx wrangler deploy` |

5. **Save and Deploy** — ۱ تا ۲ دقیقه.

### گام ۳ — بررسی موفقیت

```
https://hex-deployer.<زیردامنهٔ‌شما>.workers.dev/api/ping
```

باید چیزی شبیه این برگردد (عدد `size` = اندازهٔ کد پنل):

```json
{"ok":true,"mode":"worker","panel":"HEX v5.3.0","size":1186689}
```

سپس صفحهٔ اصلی را باز کنید، API Token کلادفلر را بدهید و «دیپلوی» را بزنید.

---

## اسکوپ توکن کلادفلر

توکن باید **دقیقاً** این دسترسی‌ها را داشته باشد:

| نوع | مجوز | برای چه |
|---|---|---|
| Account | **Workers Scripts: Edit** | ساخت و آپلود ورکر پنل |
| Account | **D1: Edit** | ساخت دیتابیس `hex-panel` |
| Account | **Workers Subdomain: Edit** | فعال‌سازی `workers.dev` |
| User | **User Details: Read** | تأیید اعتبار توکن |

ساخت: **My Profile → API Tokens → Create Token → Custom token**. بعد از دیپلوی می‌توانید توکن را revoke کنید؛ دیپلوی‌ر فقط هنگام ساخت لازمش دارد.

---

## بررسی سلامت مخزن

بدون هیچ نصب:

```bash
node tools/verify.mjs
```

با نصب miniflare (برای اجرای واقعی ورکر):

```bash
npm i -D miniflare@3
node tools/smoke.mjs
```

---

## بعد از هر تغییر در پنل

```bash
# ۱) فایل تازهٔ پنل را جایگزین کنید
cp /path/to/worker1.v20.obfuscated.compact.js panel.worker.js

# ۲) آن را دوباره داخل دیپلوی‌ر جاسازی کنید (اسکریپت build)
# ۳) اثر انگشت را تازه کنید
node tools/stamp.mjs
node tools/verify.mjs
```

اگر `verify.mjs` بگوید «پنل جاسازی‌شده == panel.worker.js» یعنی هر دو فایل هم‌خوان‌اند.

---

## نکات

- **فایل‌های JS را در گیت‌هاب به‌صورت متن ذخیره کنید** (نه با Git LFS)؛ کلادفلر برای build به محتوای خام نیاز دارد.
- اگر مخزن را private می‌کنید، دسترسی Workers Builds به همان مخزن را در کلادفلر تأیید کنید.
- این مخزن هیچ secret‌ای ندارد؛ توکن کلادفلر فقط در مرورگر خودتان وارد می‌شود و جایی ذخیره نمی‌شود.
- `no_bundle = true` یعنی wrangler فایل را همان‌طور که هست آپلود می‌کند (کد از قبل باندل‌شده است).
