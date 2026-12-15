# آموزشگاه نقش و نمک — سایت و پنل مدیریت

پروژه کامل سایت عمومی آموزشگاه به‌همراه **پنل مدیریت** و **بک‌اند**، آماده اجرا با Docker.

> سایت عمومی یک اپلیکیشن React است (`site/`). فایل `index.html` اصلی در ریشه پروژه دست‌نخورده و نسخه استاتیک قبلی در `web/` نگه داشته شده است.

## چیزی که ساخته شده

| بخش | مسیر | توضیح |
| --- | --- | --- |
| سایت عمومی | `site/` | React + Vite + React Router؛ چندصفحه‌ای (خانه، دپارتمان‌ها، دوره‌ها، ورکشاپ‌ها، جزئیات دوره، تماس) با اتصال به API |
| بک‌اند | `backend/` | Node.js + Express + Prisma + JWT |
| پنل مدیریت | `admin/` | React + Vite، کاملاً فارسی و راست‌به‌چپ |
| دیتابیس | Docker | PostgreSQL 16 |
| کش | Docker | Redis 7 |

### معماری سایت عمومی (`site/`)

```
site/src/
├── api.js                  لایه ارتباط با API
├── format.js               فرمت اعداد و قیمت فارسی
├── context/                SiteDataContext (داده سایت) و ThemeContext (دارک‌مود)
├── components/             Header, Footer, Layout, CourseCard, DepartmentCard,
│                           PriceTag, LeadForm, SectionTitle, PageHero, Reveal
├── pages/                  Home, Departments, Department, Courses, Course, Contact, NotFound
└── data/content.js         سرفصل‌های تکمیلی دوره‌ها
```

- مسیریابی با React Router: `/`، `/departments`، `/department/:slug`، `/courses`، `/course/:slug`، `/workshops`، `/contact`
- داده‌ها از API عمومی خوانده می‌شوند (قیمت، تخفیف، دپارتمان‌ها و تنظیمات) و تغییرات پنل بلافاصله دیده می‌شود.
- طراحی کرم/طلایی لوکس، هدر شیشه‌ای، دارک‌مود، انیمیشن ظهور، کارت‌های دوره و فرم مشاوره واقعی.

## راه‌اندازی سریع

```bash
docker compose up -d --build
```

| سرویس | آدرس |
| --- | --- |
| سایت عمومی | http://localhost:3000 |
| پنل مدیریت | http://localhost:8080 |
| API | http://localhost:3000/api (یا http://localhost:8080/api) |
| سلامت سرویس | http://localhost:3000/api/health |
| PostgreSQL | localhost:5432 (user: `naghsh` / pass: `naghsh` / db: `naghshnamak`) |
| Redis | localhost:6379 |

> بک‌اند مستقیماً به بیرون منتشر نمی‌شود؛ API از طریق پروکسی سایت و پنل در دسترس است. برای دسترسی مستقیم در حالت توسعه، `npm run dev` بک‌اند را روی پورت ۳۰۰۰ بالا می‌آورد.

### ورود اولیه به پنل

- ایمیل: `admin@naghshnamak.ir`
- رمز عبور: `Admin@12345`

> ⚠️ بعد از اولین ورود، از صفحه «حساب من» رمز عبور را عوض کنید. این مقادیر را می‌توانید قبل از راه‌اندازی در فایل `.env` (بر اساس `.env.example`) تغییر دهید.

## امکانات پنل مدیریت

- **داشبورد**: آمار دوره‌ها، ورکشاپ‌ها، درخواست‌ها، درآمد ثبت‌نام‌های قطعی و پرخواست‌ترین دوره‌ها
- **دوره‌ها و ورکشاپ‌ها**: افزودن/ویرایش/حذف، قیمت، درصد تخفیف، مدت، زمان‌بندی، ظرفیت، تصویر (با آپلود)، فعال/غیرفعال و ویژه
- **دپارتمان‌ها**: پوشاک، صنایع غذایی، صنایع دستی و هر دپارتمان جدید
- **درخواست‌ها**: لیست درخواست‌های مشاوره، جستجو، فیلتر وضعیت، یادداشت مدیر، ارجاع به کارمند و حذف
- **تخفیف‌ها**: کد تخفیف، درصد، دوره اختصاصی، سقف استفاده، تاریخ شروع/انقضا
- **کاربران**: مدیریت کارکنان پنل با نقش «مدیر» یا «کارمند»
- **تنظیمات**: نام آموزشگاه، شعار، تلفن، ایمیل، شبکه‌های اجتماعی، ساعات کاری و آدرس
- **حساب من**: تغییر رمز عبور

## معماری داده

مدل‌های اصلی (`backend/prisma/schema.prisma`):

- `User` — کارکنان پنل (ADMIN / STAFF)
- `Department` — دپارتمان‌های آموزشی
- `Course` — دوره یا ورکشاپ (نوع COURSE / WORKSHOP) با قیمت و درصد تخفیف
- `Discount` — کدهای تخفیف (درصدی، محدود به دوره، سقف استفاده و انقضا)
- `Lead` — درخواست مشاوره/پیش‌ثبت‌نام با وضعیت پیگیری، یادداشت و ارجاع
- `Setting` — تنظیمات سایت
- `ActivityLog` — آماده برای توسعه گزارش فعالیت

## اجرا در حالت توسعه (بدون ساخت ایمیج)

```bash
# فقط دیتابیس و کش
docker compose up -d db redis

# بک‌اند
cd backend
copy .env.example .env    # و مقادیر را تنظیم کنید
npm install
npx prisma db push
npm run seed
npm run dev              # http://localhost:3000

# پنل مدیریت (ترمینال جداگانه)
cd admin
npm install
npm run dev              # http://localhost:5173

# سایت عمومی (ترمینال جداگانه)
cd site
npm install
npm run dev              # http://localhost:5174
```

## API

همه مسیرها زیر `/api` هستند. مسیرهای مدیریتی به هدر `Authorization: Bearer <token>` نیاز دارند.

**عمومی**

- `GET /public/site` — محتوای سایت (تنظیمات، دپارتمان‌ها، دوره‌ها، ورکشاپ‌ها)
- `GET /public/courses/:slug` — جزئیات دوره + کدهای تخفیف فعال
- `GET /public/discounts/:code` — اعتبارسنجی کد تخفیف
- `POST /public/leads` — ثبت درخواست مشاوره

**احراز هویت**

- `POST /auth/login`، `GET /auth/me`، `POST /auth/logout`، `PATCH /auth/password`

**مدیریت (نیاز به ورود)**

- `/dashboard`، `/courses`، `/departments`، `/discounts`، `/leads`، `/settings`، `/uploads`
- `/users` (فقط نقش مدیر)

## پشتیبان‌گیری

```bash
docker exec naghshnamak-db pg_dump -U naghsh naghshnamak > backup.sql
docker exec -i naghshnamak-db psql -U naghsh naghshnamak < backup.sql
```

## نکات محیط واقعی

- `JWT_SECRET` را حتماً عوض کنید.
- رمز پیش‌فرض مدیر را تغییر دهید.
- پورت‌های `5432` و `6379` را از `docker-compose.yml` حذف کنید تا از بیرون قابل دسترسی نباشند.
- پشت HTTPS (Nginx/Caddy) قرار دهید.
- برای پنل مدیریت، `ADMIN_ORIGIN` را به دامنه واقعی محدود کنید.
