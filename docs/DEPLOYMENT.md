# راهنمای استقرار | Deployment

## ۱. انتخاب سرویس (تحلیل مقایسه‌ای)

| سرویس | پلن رایگان | سازگاری با معماری | محدودیت‌ها | نتیجه |
| --- | --- | --- | --- | --- |
| **Netlify + Supabase** | 100k درخواست/ماه Functions، 300 دقیقه Build/ماه، Netlify Blobs رایگان | پشتیبانی بومی Next.js (مبتنی بر OpenNext) با SSR کامل، API Routes، Server Actions و تصاویر | هر درخواست تا ۱۰ث و ۱GB RAM؛ Blobs تا ۱۰GB برای پلن رایگان | ✅ پشتیبانی‌شده |
| **Supabase** | دو پروژه، 500MB دیتابیس | PostgreSQL کامل + pgBouncer | پس از ۷ روز غیرفعالی، پروژه pause می‌شود (با فعالیت دوره‌ای جلوگیری می‌شود) | ✅ دیتابیس |
| **Vercel + Supabase** | Hobby: کافی برای سایت محلی + Vercel Blob برای تصاویر | Next.js بومی — پشتیبانی کامل SSR، API Routes، Server Actions؛ انتخاب هدف Prisma و ذخیره‌سازی تصاویر خودکار | تابع Serverless حداکثر ۱۰ث (Hobby)؛ منطقه پیش‌فرض iad1 (با vercel.json به dub1 تغییر یافته) | ✅ پشتیبانی‌شده |
| Render | سرویس Web رایگان با خوابیدن | اجرای کامل Node | خواب بعد از ۱۵ دقیقه بی‌کاری + ری‌استارت سرد؛ برای API دستگاه نامطلوب | ⚠️ کمعمولیت |
| GitHub Pages | فقط محتوای ایستا | ❌ بدون Backend/دیتابیس | اجرای Next SSR و API ممکن نیست | ❌ به‌تنهایی کافی نیست |

**ترکیب‌های پیشنهادی:** Vercel (هاست بومی Next.js) + Supabase (دیتابیس PostgreSQL) + Vercel Blob (تصاویر گزارش‌های مردمی) — یا معادل Netlify آن (Netlify + Supabase + Netlify Blobs). همه اجزای پلن رایگان‌اند و کد بدون تغییر روی هر دو می‌نشیند.

---

## ۲. استقرار روی Netlify (مسیر جایگزین ۱)

معماری پس از تغییر:

| جزء | پیاده‌سازی |
| --- | --- |
| Runtime | Netlify Functions (Node.js 22) با Runtime بومی Next.js — SSR و API Routes و Server Actions کامل |
| دیتابیس | PostgreSQL سابیس با رشته اتصال Pooler در `DATABASE_URL` |
| ORM | Prisma با driver adapter (`@prisma/adapter-pg`، موتور کاملاً جاوااسکریپتی — بدون باینری وابسته به پلتفرم) |
| تصاویر گزارش‌های مردمی | **Netlify Blobs** (رایگان، پایدار)؛ Production و Preview در دو Store جدا (`report-images` / `report-images-preview`)؛ در توسعه محلی در پوشه `uploads/reports` |
| رمزها | `DATABASE_URL`، `ENCRYPTION_KEY`، `IP_HASH_SALT`، `SETUP_SECRET_KEY` (+ اختیاری `OPEN_METEO_API_KEY`) — در پنل Netlify ست می‌شوند |
| هش رمز مدیران | PBKDF2-SHA256 با WebCrypto؛ هش‌های قدیمی Argon2id همچنان معتبرند و در اولین ورود به PBKDF2 ارتقا می‌یابند |
| پیکربندی Build | `netlify.toml` — `npm run build` با `NODE_VERSION=22` و `PRISMA_TARGET=postgres` |

### گام ۰ — پیش‌نیازها
1. مخزن GitHub (`iAliAssan/mahdiabad-weather-station`) که شاخه `main` آن آخرین تغییرات را دارد.
2. حساب رایگان در [netlify.com](https://netlify.com).
3. پروژه Supabase (موجود یا جدید) + رشته اتصال **Pooler (Transaction, port 6543)** از `Project Settings → Database → Connection string → URI`:
   ```
   postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
   ```

### گام ۱ — اتصال مخزن به Netlify
1. در داشبورد Netlify: **Add new site → Import an existing project → GitHub** و دسترسی به مخزن را بدهید.
2. مخزن را انتخاب کنید؛ Netlify به‌طور خودکار Next.js را تشخیص می‌دهد. تنظیمات پیش‌فرض از `netlify.toml` خوانده می‌شود:
   - Build command: `npm run build`
   - Publish directory: `.next`
   - Node: 22 — `PRISMA_TARGET=postgres`
3. **Deploy** بزنید. اولین Build بدون متغیرهای محیطی دیتابیس، فقط خروجی Build را می‌سازد (در فاز Build هیچ کوئری دیتابیس اجرا نمی‌شود — ببینید `isStaticBuildPhase` در `src/lib/env.ts`)؛ اجرای واقعی در گام بعدی کامل می‌شود.

### گام ۲ — متغیرهای محیطی (Netlify UI)
مسیر: **Site configuration → Environment variables → Add a variable**

| متغیر | مقدار | یادداشت |
| --- | --- | --- |
| `DATABASE_URL` | رشته Pooler سابیس (با `?pgbouncer=true`) | ⚠️ برای Production و Preview هر دو اضافه شود |
| `ENCRYPTION_KEY` | ≥۳۲ نویسه تصادفی | ⚠️ **دقیقاً همان مقدار قبلی** — وگرنه رمزهای HMAC دستگاه‌های موجود قابل رمزگشایی نیست |
| `IP_HASH_SALT` | رشته تصادفی | نمک هش IP در لاگ‌ها |
| `SETUP_SECRET_KEY` | رشته تصادفی | فقط تا ساخت اولین مدیر؛ پس از آن حذف یا تغییر دهید |
| `OPEN_METEO_API_KEY` | اختیاری | جلوگیری از 429 روی IP مشترک — کلید رایگان از open-meteo.com |

نکته: `NETLIFY` و `CONTEXT` را دستی ست نکنید؛ Netlify خودش در Build و Functions تزریق می‌کند (برای جداسازی Store تصاویر Production/Preview استفاده می‌شوند).

### گام ۳ — دیتابیس production (Supabase)
- **دیتابیس موجود Supabase:** هیچ مهاجرتی لازم نیست — جداول و داده‌ها دست‌نخورده می‌مانند؛ فقط همان `DATABASE_URL` را به Netlify بدهید.
- **دیتابیس تازه:** جداول را یک‌بار بسازید و نقش‌های سیستمی را seed کنید (پیش از ساخت اولین مدیر — وگرنه `/admin/setup` خطای ۵۰۰ می‌دهد):
  ```bash
  # روی سیستم خودتان؛ DATABASE_URL به سابیس production اشاره کند
  DATABASE_URL="<رشته Pooler>" npm run db:push:postgres
  DATABASE_URL="<رشته Pooler>" npm run db:generate:postgres && DATABASE_URL="<رشته Pooler>" bun scripts/seed-roles-postgres.ts
  # مناطق مقایسه پیش‌فرض (بندرعباس، قشم، میناب) — قابل ویرایش از پنل
  DATABASE_URL="<رشته Pooler>" bun scripts/seed-nearby-postgres.ts
  ```
- **انتقال داده‌های توسعه محلی (SQLite) به Supabase — فرایند ایمن بدون حذف:**
  ```bash
  # ۱) خروجی کامل از SQLite (فایل اصلی دست‌نخورده می‌ماند)
  npm run data:export           # → data-export-…json
  # ۲) ورود فقط-افزودنی به Postgres (هیچ رکوردی بازنویسی/حذف نمی‌شود؛
  #    تعداد رکوردها قبل/بعد برای راستی‌آزمایی چاپ می‌شود)
  DATABASE_URL="<رشته Pooler>" npm run data:import data-export-…json
  ```
  فایل SQLite را تا زمانی که استقرار جدید کاملاً راستی‌آزمایی نشده نگه دارید.
- برای اعمال اسکیمای جدید در آینده روی سابیس:
  ```bash
  DATABASE_URL="<رشته Pooler>" npx prisma db push --schema prisma/schema.postgres.prisma
  ```

### گام ۴ — Deploy نهایی و راستی‌آزمایی
پس از ست‌کردن متغیرها: **Deploys → Trigger deploy → Clear cache and deploy site**. چک‌لیست راستی‌آزمایی:

| # | بررسی | انتظار |
| --- | --- | --- |
| 1 | صفحه اصلی (`/`) | آب‌وهوای لحظه‌ای، پیش‌بینی ۲۴ ساعته و نمودارها |
| 2 | صفحه تاریخچه (`/history`) + مقایسه (`/compare`) | داده‌های واقعی، بدون داده جعلی |
| 3 | `/admin/login` با مدیر موجود | ورود موفق (هش Argon2id قدیمی هم پذیرفته می‌شود) |
| 4 | `POST /api/v1/device/readings` از ایستگاه | خوانش ذخیره می‌شود |
| 5 | ارسال گزارش مردمی **با عکس** | در صف تایید می‌نشیند؛ تصویر در Blobs ذخیره می‌شود |
| 6 | تایید گزارش در پنل | عکس عمومی می‌شود (`/api/site/report-image/…`) |
| 7 | کلیدهای API (`/api/v1/weather/current` با هدر کلید) | پاسخ ۲۰۰ |

### گام ۵ — راه‌اندازی اولیه (فقط دیتابیس تازه)
`https://<site>.netlify.app/admin/setup` → کلید راه‌اندازی + نام کاربری + رمز قوی → اولین مدیر کل. مدیران موجود سابیس با همان نام کاربری و رمز قبلی وارد می‌شوند.

### ۲.۶ — نکات پلن رایگان Netlify
- **Functions:** ۱۰۰k درخواست/ماه + ۳۰۰ دقیقه زمان اجرا/ماه — برای یک سایت روستایی به‌فراوانی کافی است.
- **Build:** ۳۰۰ دقیقه/ماه؛ هر Deploy حدود ۲–۳ دقیقه.
- **Netlify Blobs:** رایگان تا ۱۰GB ذخیره‌سازی و عملیات کافی برای تصاویر گزارش‌ها (تصاویر با sharp تا عرض ۱۲۸۰px فشرده و بازکدگذاری می‌شوند، معمولاً ~۱۰۰–۳۰۰KB برای هر عکس).
- **ورود مدیر:** PBKDF2 (۶۰۰k تکرار) روی Netlify محدودیت CPU ندارد (برخلاف Workers) و در چند صد میلی‌ثانیه انجام می‌شود.
- **سرور سرد:** اولین درخواست پس از بی‌کارچگی ممکن است ~۱–۲ ثانیه طولانی‌تر باشد؛ کش Open-Meteo در دیتابیس این اثر را برای داده‌های هواشناسی جبران می‌کند.

### ۲.۷ — رفتار در زمان Build
حین `next build` هیچ اتصال دیتابیس برقرار نمی‌شود: همه صفحات `force-dynamic` هستند و فقط در زمان اجرا از `DATABASE_URL` استفاده می‌کنند؛ تنها پیش‌تولید صفحه ۴۰۴ از root layout می‌گذرد و تنظیمات پیش‌فرض کامپایل‌شده را می‌گیرد. بنابراین Build حتی بدون متغیرهای محیطی هم سبز می‌ماند — اشتباه پیکربندی دیتابیس فقط در Runtime (نه در Build) دیده می‌شود، پس گام ۴ را حتماً کامل طی کنید. (این رفتار در Vercel هم یکسان است — بند ۳.۷.)

---

## ۳. استقرار روی Vercel + Supabase (مسیر جایگزین ۲ — پشتیبانی کامل)

معماری روی Vercel:

| جزء | پیاده‌سازی |
| --- | --- |
| Runtime | Vercel Functions (Node.js 22) — SSR و API Routes و Server Actions کامل؛ منطقه `dub1` (دوبلین) از طریق `vercel.json` برای نزدیکی به دیتابیس سابیس (eu-west-1) |
| دیتابیس | همان PostgreSQL سابیس — بدون هیچ تغییری؛ فقط همان `DATABASE_URL` را در Vercel هم ست کنید |
| ORM | Prisma با driver adapter (`@prisma/adapter-pg`)؛ `scripts/build.mjs` با دیدن `VERCEL=1` خودکار کلاینت PostgreSQL را generate می‌کند |
| تصاویر گزارش‌های مردمی | **Vercel Blob** (تصاویر private) — با اتصال یک Blob Store به پروژه فعال می‌شود؛ Production و Preview با پیشوند کلید جدا (`reports/` و `reports-preview/`) از هم تفکیک می‌شوند |
| رمزها | همان متغیرهای Netlify — از همان مقادیر استفاده کنید (تا رمزهای دستگاه و نشست‌ها معتبر بمانند) |
| پیکربندی | `vercel.json` — تشخیص چارچوب خودکار؛ Build command همان `npm run build` مخزن |

### گام ۰ — پیش‌نیازها
1. همان مخزن GitHub (`iAliAssan/mahdiabad-weather-station`)، شاخه `main`.
2. حساب رایگان در [vercel.com](https://vercel.com) (پلن Hobby — برای سایت غیرتجاری کافی است).
3. همان پروژه Supabase موجود — دیتابیس، جداول، نقش‌ها و داده‌ها همه باقی می‌مانند؛ هیچ مهاجرتی لازم نیست.

### گام ۱ — ایمپورت مخزن در Vercel
1. داشبورد Vercel: **Add New… → Project → Import Git Repository** و مخزن را انتخاب کنید.
2. Vercel به‌طور خودکار Next.js و Build command (`npm run build`) را تشخیص می‌دهد — چیزی تغییر ندهید. (فایل `vercel.json` مخزن منطقه توابع را `dub1` می‌کند.)
3. هنوز Deploy نزنید؛ اول متغیرهای محیطی را بدهید (گام ۲).

### گام ۲ — متغیرهای محیطی (Vercel UI)
مسیر: **Settings → Environment Variables** — هر متغیر را برای هر سه محیط (Production و Preview و Development) اضافه کنید:

| متغیر | مقدار | یادداشت |
| --- | --- | --- |
| `DATABASE_URL` | همان رشته Pooler سابیس که برای Netlify ست کردید | ⚠️ دیتابیس مشترک است؛ دو میزبان هم‌زمان به آن وصل می‌شوند |
| `ENCRYPTION_KEY` | ⚠️ **دقیقاً همان مقدار Netlify** | وگرنه رمز HMAC دستگاه‌ها قابل رمزگشایی نیست |
| `IP_HASH_SALT` | همان مقدار قبلی | برای سازگاری لاگ‌ها |
| `SETUP_SECRET_KEY` | همان مقدار قبلی | فقط تا ساخت اولین مدیر |
| `OPEN_METEO_API_KEY` | اختیاری | همان کلید open-meteo.com |

نکته: `VERCEL` و `VERCEL_ENV` را دستی ست نکنید؛ Vercel خودش تزریق می‌کند (برای انتخاب خودکار هدف Prisma و تفکیک پیشوند تصاویر Production/Preview استفاده می‌شوند).

### گام ۳ — Blob Store تصاویر (یک‌بار)
1. داشبورد Vercel: **Storage → Create Database → Blob** → نام دلخواه (مثلاً `mahdiabad-images`) → منطقه نزدیک (مثلاً `fra1` یا `iad1`).
2. پس از ساخت: **Connect to project** → پروژه ایستگاه را انتخاب کنید.
3. Vercel متغیر `BLOB_READ_WRITE_TOKEN` را خودکار برای همه محیط‌ها ست می‌کند — کد همین متغیر را تشخیص می‌دهد و ذخیره تصاویر را از فایل‌سیستم به Vercel Blob منتقل می‌کند. هیچ کار دیگری لازم نیست.

> بدون Blob Store هم سایت کار می‌کند؛ فقط آپلود عکس گزارش‌های مردمی خطا می‌دهد (بقیه امکانات سالم است).

### گام ۴ — Deploy و راستی‌آزمایی
**Deploy** بزنید. چک‌لیست (همان چک‌لیست Netlify):

| # | بررسی | انتظار |
| --- | --- | --- |
| ۱ | صفحه اصلی (`/`) | آب‌وهوای لحظه‌ای، پیش‌بینی و نمودارها |
| ۲ | `/history` و `/compare` | داده‌های واقعی از همان دیتابیس سابیس |
| ۳ | `/admin/login` | ورود با همان مدیران موجود (دیتابیس مشترک است) |
| ۴ | ارسال گزارش مردمی با عکس | در صف تأیید؛ تصویر در Vercel Blob ذخیره می‌شود |
| ۵ | `/api/v1/weather/current` با کلید API | پاسخ ۲۰۰ |

### ۳.۶ — نکات پلن رایگان Vercel
- **Hobby:** توابع Serverless با حداکثر ۱۰ث و ۲۵۰GB-ثانیه/ماه زمان اجرا؛ برای این سایت کاملاً کافی است.
- **Vercel Blob:** پلن Hobby شامل ۱GB ذخیره‌سازی و عملیات کافی است (تصاویر با sharp تا عرض ۱۲۸۰px فشرده می‌شوند؛ ~۱۰۰–۳۰۰KB برای هر عکس).
- **سرور سرد:** مانند Netlify؛ کش Open-Meteo در دیتابیس اثر آن را کم می‌کند.
- **سرعت دیتابیس:** منطقه `dub1` (دوبلین) نزدیک‌ترین منطقه Vercel به سابیس `eu-west-1` (ایرلند) است.

### ۳.۷ — مهاجرت از Netlify و نکات انتقال
- **دیتابیس:** مشترک است — هیچ نقشی ندارد که روی کدام میزبانی ست شده باشد؛ فقط همان رشته اتصال را در Vercel هم ثبت کنید.
- **تصاویر گزارش‌های موجود:** تصاویری که قبلاً در Netlify Blobs ذخیره شده‌اند به Vercel Blob منتقل نمی‌شوند. اگر گزارش تأییدشده‌ای با عکس دارید، عکس‌ها را از داشبورد Netlify (Integrations → Blobs) دانلود و دوباره آپلود کنید یا از طریق پنل، گزارش را با عکس جدید ثبت کنید. (اگر هنوز تصویری تأیید نکرده‌اید — که در راه‌اندازی تازه این‌طور است — نیازی به کاری نیست.)
- **سازگاری متقابل:** کد بدون تغییر روی هر دو میزبان کار می‌کند — می‌توانید Netlify را به‌عنوان گزینه بازگشت (fallback) فعال نگه دارید یا سایت آن را متوقف کنید.
- **دامنه شخصی:** در Vercel: Settings → Domains؛ اگر دامنه‌ای روی Netlify بود، ابتدا DNS را به Vercel منتقل کنید.

## ۴. نکات عملیاتی

- **CORS:** پیش‌فرض same-origin است؛ اگر دامنه جدا برای مصرف API خواستید، در `next.config.ts` هدرهای CORS را برای مبدأهای مجاز اضافه کنید.
- **Rate Limit حافظه‌ای:** در محیط Serverless هر نمونه پنجره خود را دارد (محافظت واقعی‌تر برای کلیدها از سقف‌های دیتابیسی requestCount پیگیری می‌شود). برای سقف‌های سفت‌وسخت، ماژول `src/lib/api/rate-limit.ts` را با Upstash Redis جایگزین کنید (رابط تابع ثابت است).
- **پشتیبان‌گیری:** در Supabase از Database → Backups نسخه روزانه خودکار در پلن رایگان فعال است؛ خروجی دستی: `pg_dump`. تصاویر گزارش‌ها هم از داشبورد میزبان قابل مشاهده‌اند (Netlify: Integrations → Blobs؛ Vercel: Storage → Blob).
- **پاکسازی دوره‌ای:** اجرای ماهانه (مثلاً با GitHub Actions/Cron):
  ```sql
  DELETE FROM ApiUsageLog WHERE createdAt < now() - interval '90 days';
  DELETE FROM SystemLog     WHERE createdAt < now() - interval '90 days';
  DELETE FROM AdminSession  WHERE expiresAt < now();
  DELETE FROM CacheEntry    WHERE expiresAt < now();
  ```
- **مانیتورینگ ساده:** داشبورد پنل (خطاهای اخیر + وضعیت پیش‌بینی + آخرین ارتباط دستگاه) هر ۶۰ ثانیه رفرش می‌شود؛ Netlify در تب Deploys لاگ هر تابع را نگه می‌دارد.

## ۵. اجرای مستقل (VPS/Docker)

```bash
bun install
bun run build            # کلاینت Prisma برای هدف پیش‌فرض تولید می‌شود
DATABASE_URL=... ENCRYPTION_KEY=... NODE_ENV=production \
  bun run start          # next start -p 3000
```

پشت Nginx/Caddy با HTTPS قرار دهید؛ `X-Forwarded-For` را از پروکسی پاس دهید تا Rate Limit بر اساس IP درست کار کند.
