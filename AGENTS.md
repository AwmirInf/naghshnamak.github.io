# AGENTS.md — راهنمای پروژه «نقش و نمک»

> **اول این فایل را کامل بخوان، بعد هر تغییری بده.**
> این سند نقشه‌ی کل پروژه است: فرانت، بک‌اند، دیتابیس، اجرا و قوانین کاری.
> اگر جایی از کد با این سند تناقض داشت، اول با اجرای تست/بیلد حقیقت را پیدا کن، بعد کد را اصلاح کن.

---

## ۱) پروژه چیست؟

«آموزشگاه فنی و حرفه‌ای نقش و نمک» — یک سایت + پنل کاربر (دانشجو) + پنل مدیریت، روی **یک سرور واحد**:

- **سایت عمومی**: معرفی آموزشگاه، دپارتمان‌ها، دوره‌ها، ورکشاپ‌ها و فرم «مشاوره رایگان».
- **حساب دانشجویی**: ثبت‌نام/ورود با شماره موبایل، پروفایل، دوره‌های ثبت‌نام‌شده و درخواست‌های مشاوره.
- **پنل ادمین**: مدیریت دوره‌ها، دپارتمان‌ها، کدهای تخفیف، درخواست‌ها (لیدها)، کاربران و تنظیمات سایت.

اصل مهم معماری: **Postgres و Redis نداریم.** دیتا در یک فایل JSON (`backend/data/db.json`) نگه داشته می‌شود و کش در حافظه‌ی سرور است. فقط **یک نمونه** از سرور مجاز است اجرا شود (دو پروسس روی یک فایل JSON = خرابی دیتا).

---

## ۲) تکنولوژی‌ها

| بخش | تکنولوژی |
|---|---|
| فرانت سایت | React 18 + Vite 6 + React Router 6 + Lucide Icons |
| استایل فرانت | یک فایل CSS سراسری (`site/src/styles.css`) + CSS Variables — بدون Tailwind/Styled-components |
| فونت | Vazirmatn (از CDN در `site/index.html`) |
| بک‌اند | Node.js 20 + Express 4 (ESM — همه فایل‌ها `import/export` و `"type": "module"`) |
| ولیدیشن | Zod — اسکیماها داخل فایل روت‌ها هستند |
| احراز هویت | JWT (`jsonwebtoken`) + هش رمز با `bcryptjs` |
| امنیتی | `helmet`، `cors`، `express-rate-limit`، `compression`، `morgan` |
| دیتابیس | فایل JSON تک‌فایل با صف ذخیره سریالی (`backend/src/lib/store.js`) |
| کش | کش درون‌حافظه‌ای با TTL (`backend/src/lib/cache.js`) |
| پنل ادمین | یک اپ Vite جدا در پوشه `admin/` که بک‌اند زیر `/admin` سرو می‌کند |
| اجرا | Docker Compose — یک کانتینر، پورت ۳۰۰۰ |

زبان رابط کاربری **فارسی و RTL** است. پیام‌های خطا هم فارسی‌اند.

---

## ۳) نقشه پوشه‌های ریپو

```
.
├── AGENTS.md                  ← همین فایل؛ قبل از هر کاری بخوان
├── docker-compose.yml         ← اجرای کامل با Docker (پورت 3000)
├── Dockerfile                 ← بیلد فرانت‌ها و اجرای سرور در یک ایمیج
│
├── site/                      ← فرانت سایت عمومی (React + Vite)
│   ├── index.html             ← پوسته HTML، فونت، اسکریپت ضد فلش تم
│   ├── vite.config.js         ← پورت dev روی 5174 + پروکسی /api به بک‌اند
│   ├── public/                ← favicon و...
│   └── src/
│       ├── main.jsx           ← نقطه ورود React (Providerها + Router)
│       ├── App.jsx            ← تعریف همه مسیرها (Routes)
│       ├── styles.css         ← کل استایل سایت (خیلی مهم؛ بخش ۵ را ببین)
│       ├── assets/            ← logo.png (روشن) و logo-square.png (تیره)
│       ├── lib/               ← ابزارها: api.js، format.js، socials.js
│       ├── context/           ← ThemeContext، StudentAuthContext، SiteDataContext
│       ├── data/              ← content.js (محتوای استاتیک تکمیلی صفحات)
│       ├── components/
│       │   ├── layout/        ← Header، Footer، Layout (اسکلت صفحات)
│       │   ├── ui/            ← کامپوننت‌های نمایشی: PageHero، Reveal، کارت‌ها و...
│       │   └── forms/         ← LeadForm (فرم مشاوره)، Select (دراپ‌داون کاستوم)
│       └── pages/
│           ├── HomePage، CoursesPage، CoursePage، DepartmentsPage،
│           ├── DepartmentPage، ContactPage، NotFoundPage
│           └── auth/          ← LoginPage، RegisterPage، ProfilePage
│
├── admin/                     ← فرانت پنل مدیریت (اپ Vite جدا؛ به آن دست نزن مگر لازم باشد)
│
├── backend/
│   ├── package.json           ← اسکریپت‌ها: start / dev / seed
│   ├── data/db.json           ← دیتابیس JSON (در Docker روی volume به نام app_data)
│   ├── uploads/               ← فایل‌های آپلودشده
│   └── src/
│       ├── server.js          ← نقطه ورود سرور: میدل‌ورها، مانت روت‌ها، سرو فایل استاتیک
│       ├── config.js          ← همه تنظیمات از Environment (جدول بخش ۷)
│       ├── seed.js            ← اسکریپت پرکردن دیتای اولیه (npm run seed)
│       ├── seed-data.js       ← داده خام اولیه برای سید
│       ├── curriculum.js      ← سرفصل‌های پیش‌فرض دوره‌ها
│       ├── course-order.js    ← مرتب‌سازی دوره‌ها
│       ├── lib/
│       │   ├── store.js       ← دیتابیس JSON: load/save و CRUD روی کالکشن‌ها
│       │   ├── cache.js       ← کش درون‌حافظه‌ای (get/set/del با TTL ثانیه)
│       │   └── utils.js      ← ApiError، asyncHandler و توابع کمکی عمومی
│       ├── middleware/
│       │   ├── auth.js        ← احراز هویت ادمین (JWT کاربران پنل)
│       │   ├── studentAuth.js ← احراز هویت دانشجو (JWT با claim یعنی kind: 'student')
│       │   ├── validate.js    ← اجرای اسکیمای Zod روی بدنه درخواست
│       │   └── error.js       ← هندلرهای خطای سراسری و 404
│       └── routes/            ← هر فایل = یک دامنه از API (جدول بخش ۶)
│
└── web/                       ← عکس‌های استاتیک سایت؛ بک‌اند زیر /site-images سرو می‌کند
```

> قاعده‌ی مسیر ایمپورت‌ها: عمق پوشه را با `../` درست حساب کن. بعد از جابه‌جایی هر فایل، **حتماً بیلد بگیر** تا ایمپورت‌های خراب معلوم شوند.

---

## ۴) فرانت سایت (`site/`)

### ۴.۱) نقطه ورود و مسیرها

- `src/main.jsx`: ترتیب Providerها مهم است:
  `BrowserRouter ← ThemeProvider ← SiteDataProvider ← ScrollToTop + App`
  و `StudentAuthProvider` داخل `App.jsx` دور `Routes` پیچیده شده است.
- `src/App.jsx`: صفحه اصلی (`HomePage`) و صفحات احراز هویت (`login/register/profile`) **eager** لود می‌شوند؛ بقیه با `lazy()` تنبل لود می‌شوند تا باندل اولیه کوچک بماند. مسیرها:

| مسیر | کامپوننت | توضیح |
|---|---|---|
| `/` | `HomePage` | صفحه اصلی |
| `/departments` | `DepartmentsPage` | لیست دپارتمان‌ها |
| `/department/:slug` | `DepartmentPage` | صفحه یک دپارتمان |
| `/courses` | `CoursesPage` | لیست دوره‌ها |
| `/workshops` | `CoursesPage type="WORKSHOP"` | لیست ورکشاپ‌ها |
| `/course/:slug` | `CoursePage` | جزئیات دوره + فرم مشاوره همان دوره |
| `/contact` | `ContactPage` | تماس و فرم مشاوره عمومی |
| `/login` | `pages/auth/LoginPage` | ورود دانشجو |
| `/register` | `pages/auth/RegisterPage` | ثبت‌نام دانشجو |
| `/profile` | `pages/auth/ProfilePage` | پروفایل دانشجو (بدون ورود، پیام راهنما نشان می‌دهد) |
| `*` | `NotFoundPage` | ۴۰۴ |

- `ScrollToTop`: با هر تغییر مسیر، اسکرول به بالای صفحه برمی‌گردد (instant).
- **انیمیشن جابه‌جایی صفحات**: در `Layout.jsx` روی `<div className="page-transition" key={location.pathname}>` دور `<Outlet/>` پیچیده شده؛ با هر تغییر مسیر، کلاس `page-in` (fade + حرکت عمودی ملایم + بلر) اجرا می‌شود. پس هنگام ناوبری صفحه «یکهویی» عوض نمی‌شود. کی‌انیمیشن در `styles.css` با نام `page-in` است.
- **صفحات ورود/ثبت‌نام عمداً بدون فوترند** تا فرم کامل در یک صفحه جا شود و نیاز به اسکرول نباشد (در `Layout.jsx` با `isAuthPage` فوتر مخفی می‌شود). فرم ثبت‌نام دو ستونه است (`auth-form-grid`) و روی موبایل تک‌ستونه می‌شود؛ کارت ورود حداکثر `420px` و کارت ثبت‌نام `580px` پهنا دارد — اینپوت‌ها عریض و کشیده نمی‌شوند.

### ۴.۲) کانتکست‌ها (State سراسری)

| کانتکست | فایل | چه می‌دهد | توضیح |
|---|---|---|---|
| تم | `context/ThemeContext.jsx` | `{ theme, isDark, toggle }` | از `localStorage` خوانده می‌شود؛ اگر ذخیره نشده باشد تم سیستم‌عامل (`prefers-color-scheme`) ملاک است. روی `<html data-theme="dark">` ست می‌شود. کلید ذخیره: `nn-site-theme` |
| داده سایت | `context/SiteDataContext.jsx` | `{ loading, error, reload, settings, departments, courses, workshops }` | یک بار `GET /api/public/site` را می‌خواند و بین همه صفحات به اشتراک می‌گذارد |
| احراز دانشجو | `context/StudentAuthContext.jsx` | `{ student, token, loading, login, register, logout, refresh }` | توکن در `localStorage` با کلید `nn_student_token`. هنگام لود اگر توکن باشد `/student/me` صدا زده می‌شود؛ توکن نامعتبر پاک می‌شود. **توجه:** تا وقتی `loading` تمام نشده، صفحات ورود/ثبت‌نام/پروفایل نباید «وارد نشده» فرض شوند |

### ۴.۳) هدر (مهم‌ترین کامپوننت)

فایل: `site/src/components/layout/Header.jsx`

اقلام هدر همیشه **همه با هم** حاضرند:

- لوگو: در تم روشن `logo.png`، در تم تیره `logo-square.png` (از `src/assets/`). لوگو گرد (مدالیون) و لبه‌هایش با ماسک گرادیانی محو می‌شود — استایل در `.site-header .header-logo` در `styles.css`.
- لینک‌های ناوبری با آیکون Lucide: خانه `House`، دپارتمان‌ها `Building2`، دوره‌ها `BookOpen`، ورکشاپ‌ها `Wrench`، تماس و مشاوره `Phone`.
- دکمه تم: آیکون `Moon`/`Sun` (نه ایموجی).
- اگر کاربر وارد نشده: «ورود» (`LogIn`) + «ثبت‌نام» (`UserPlus`). **ثبت‌نام خط دور (outline) ندارد**؛ یک قرص طلایی ملایم است (کلاس `header-auth-link--register`).
- اگر کاربر وارد شده: «پروفایل من» + «خروج».
- دکمه طلایی «مشاوره رایگان» با آیکون `Mail` → مسیر `/contact`.
- دکمه منوی موبایل (`Menu`/`X`)؛ منوی کشویی موبایل هم ورود/ثبت‌نام (یا پروفایل/خروج) و «مشاوره رایگان» را دارد.
- منو با تغییر مسیر، کلیک بیرون و کلید Escape بسته می‌شود.

برای اضافه‌کردن لینک منو: آرایه‌ی `LINKS` در همین فایل را ویرایش کن (آیکون را از `lucide-react` ایمپورت کن).

### ۴.۴) کامپوننت‌ها

**`components/layout/`**

- `Layout.jsx`: هدر + محتوای صفحه (با انیمیشن) + فوتر؛ فوتر در صفحات ورود/ثبت‌نام مخفی است.
- `Header.jsx`: بالا توضیح داده شد.
- `Footer.jsx`: پس‌زمینه فوتر همیشه تیره است، پس لوگوی آن همیشه `logo-square.png` است. لینک‌های سریع، دپارتمان‌ها (از `SiteDataContext`) و اطلاعات تماس (از `settings`).

**`components/ui/`** (نمایشی و قابل استفاده مجدد)

- `PageHero` (هیروی صفحات داخلی)، `SectionTitle`، `Reveal` (انیمیشن ظاهرشدن هنگام اسکرول)، `PriceTag` (قیمت و تخفیف)، `DepartmentCard`، `CourseCard`، `SocialIcons`، `ScrollToTop`.

**`components/forms/`**

- `LeadForm.jsx`: فرم درخواست مشاوره (در خانه، تماس و صفحه دوره استفاده می‌شود).
  - فیلدها: نام، شماره تماس، دپارتمان (اختیاری)، دوره (اختیاری، بعد از انتخاب دپارتمان خودکار اولین دوره‌ی همان دپارتمان پیشنهاد می‌شود)، کد تخفیف (اعتبارسنجی آنی با `checkDiscount`)، توضیحات.
  - اگر `courseSlug` پراپ داده شده باشد (صفحه دوره)، دوره بالای فرم نمایش داده می‌شود و دراپ‌داون دوره پنهان است؛ هنگام ارسال حتماً `courseSlug` فعال به بک‌اند می‌رود.
- `Select.jsx`: دراپ‌داون کاستوم (فقط یک دراپ‌داون در کل صفحه باز می‌ماند).
  **نکته:** مقدار دپارتمان در فرم «عنوان» دپارتمان ذخیره می‌شود (`departmentText`)، ولی دوره‌ها با `departmentSlug` فیلتر می‌شوند — هنگام فیلتر، اول دپارتمان را با عنوان پیدا کن، بعد با `slug` اش فیلتر کن (باگ قبلی دقیقاً همین بود).

**`lib/`**

- `api.js`: تنها لایه‌ی ارتباط با بک‌اند. تابع `request()` هدرها (JSON و توکن) و پیام‌های خطای فارسی را مدیریت می‌کند. توابع آماده: `fetchSiteContent`، `fetchCourse`، `submitLead`، `checkDiscount`، `registerStudent`، `loginStudent`، `fetchStudentMe`، `fetchStudentProfile`، `updateStudentProfile`، `changeStudentPassword`، `logoutStudent`، `imageUrl`.
  برای هر اندپوینت جدید بک‌اند، اول اینجا تابعش را اضافه کن، بعد در صفحه صدا بزن.
- `format.js`: فرمت‌کردن عدد/قیمت/تاریخ فارسی.
- `socials.js`: ساخت لیست شبکه‌های اجتماعی از روی تنظیمات سایت.

### ۴.۵) صفحات احراز هویت (`pages/auth/`)

- `LoginPage`: شماره موبایل + رمز (با دکمه نمایش/مخفی رمز). اگر از قبل وارد شده باشد، به `/profile` (یا `?from=`) ریدایرکت می‌شود.
- `RegisterPage`: نام و نام خانوادگی، موبایل، ایمیل (اختیاری)، رمز + تکرار رمز؛ اعتبارسنجی سمت کلاینت قبل از ارسال (رمز حداقل ۶ کاراکتر و تکرارش برابر).
- `ProfilePage`: ویرایش نام/ایمیل، تغییر رمز (رمز فعلی + رمز جدید + تکرار)، لیست دوره‌های ثبت‌نام‌شده (وضعیت `ENROLLED`)، لیست همه درخواست‌ها و دکمه خروج.
  - **دام‌های قبلی که تکرارشان نکن:** `Link` باید از `react-router-dom` ایمپورت شده باشد؛ فیلدهای فرم باید بعد از لودشدن دانشجو با `useEffect` پر شوند (چون `student` ابتدا `null` است)؛ `student.requests` ممکن است تعریف‌نشده باشد — همیشه با `Array.isArray` گارد بگذار.

### ۴.۶) استایل‌ها (`styles.css`) — قوانین بازی

- **یک فایل CSS سراسری** است؛ هیچ CSS-in-JS یا Tailwind نداریم. هر کلاس جدیدی که در JSX استفاده می‌کنی باید در همین فایل تعریف شده باشد، وگرنه آن بخش **بدون استایل** می‌ماند (باگ‌های قبلی: کلاس‌های پروفایل و `btn-link` تعریف نشده بودند).
- رنگ‌ها فقط از متغیرها (`var(--bg)`, `--surface`, `--gold` و...) — رنگ ثابت وسط کامپوننت نگذار.
- تم تاریک با `[data-theme='dark']` روی `:root` تعریف می‌شود؛ فقط متغیرها عوض می‌شوند و بقیه‌ی CSS خودکار هماهنگ می‌شود. متغیرهای `--green/--red/--blue` و نسخه‌های `-soft` آن‌ها را هم در هر دو حالت نگه دار.
- جهت صفحه RTL است (`dir="rtl"` در `index.html`). برای فیلدهای لاتین (موبایل، ایمیل، کد تخفیف) `dir="ltr"` بگذار.
- فونت سراسری Vazirmatn است؛ از هاردکد فونت در کامپوننت‌ها خودداری کن (از `var(--font)` استفاده می‌شود).
- انیمیشن‌ها: `float` (کارت‌های شناور)، `shimmer` (اسکلتون)، `select-in`، `page-in` (جابه‌جایی صفحات)، `reveal` (ظاهرشدن). احترام به `prefers-reduced-motion` با یک بلاک سراسری در انتهای فایل انجام شده؛ انیمیشن جدید هم خودکار پوشش داده می‌شود.
- بریک‌پوینت‌های اصلی: `1024`، `900` (منوی موبایل فعال می‌شود) و `640` (موبایل کوچک؛ در هدر فقط لوگو + تم + منو می‌مانند و بقیه داخل منوی کشویی‌اند).

---

## ۵) بک‌اند (`backend/`)

### ۵.۱) جریان راه‌اندازی (`src/server.js`)

1. میدل‌ورهای عمومی: `helmet` (با CSP خاموش، چون بیلد Vite اینلاین دارد)، `cors`، `morgan` (لاگ)، `compression`، پارس بدنه JSON (سقف ۲MB).
2. ریت‌لیمیت سراسری روی `/api` (پیش‌فرض ۳۰۰ درخواست در دقیقه؛ با متغیر `API_RATE_LIMIT` قابل تغییر).
3. فایل‌های استاتیک: `/uploads` و `/site-images` (پوشه `web/`).
4. مانت روت‌ها روی `/api/*` (جدول بخش ۶).
5. سرو پنل ادمین در `/admin` و سایت عمومی در ریشه، با fallback اسپا (برای مسیرهای فرانت `index.html` برمی‌گردد؛ مسیرهای `/api` و `/admin` و `/uploads` و `/site-images` از fallback مستثنا هستند).
6. در شروع سرور: اگر فایل دیتابیس خالی/جدید باشد سید اولیه اجرا می‌شود؛ بعد روی `config.port` گوش می‌دهد. با دریافت SIGINT/SIGTERM دیتابیس ذخیره و پروسس تمیز خارج می‌شود.

### ۵.۲) دیتابیس JSON — `src/lib/store.js`

- کل دیتا هنگام استارت در حافظه لود می‌شود (`loadDb`) و هر تغییر با `saveDb` روی دیسک نوشته می‌شود.
- ذخیره‌سازی **سریالی و اتمیک** است: یک صف (`saveQueue`) تضمین می‌کند دو ذخیره هم‌زمان روی هم نیفتند و فایل با نام موقت نوشته و rename می‌شود.
- کالکشن‌ها: `users`، `students`، `departments`، `courses`، `discounts`، `leads` + یک آبجکت `settings` + شمارنده‌های `seq` برای id.
- توابع اصلی: `all(name)`، `find(name, pred)`، `findOne(name, pred)`، `findById(name, id)`، `insert(name, data)` (با اعمال پیش‌فرض‌ها و چک یکتایی)، `update(name, id, data)`، `remove(name, id)`، `getSettingsMap()`، `setSettings(patch)`.
- **قانون طلایی:** بعد از هر تغییری در روت‌ها حتماً `await saveDb()` بزن؛ وگرنه تغییر فقط در حافظه می‌ماند و با ری‌استارت می‌پرد.
- فیلدهای یکتا (در صورت نقض خطا برمی‌گردد): ایمیل کاربران، موبایل و ایمیل دانشجو، slug دپارتمان و دوره، کد تخفیف.
- **فقط یک پروسس** سرور روی این فایل مجاز است.

### ۵.۳) کش — `src/lib/cache.js`

کش درون‌حافظه‌ای ساده با TTL (ثانیه): `cacheGet`، `cacheSet(key, value, ttlSeconds)`، `cacheDel(key)` و کلید ثابت `PUBLIC_SITE_CACHE_KEY`.
مهم‌ترین استفاده: پاسخ `/api/public/site` تا ۱۲۰ ثانیه در حافظه سرور کش می‌شود و هدر `Cache-Control: public, max-age=30` برای مرورگر دارد. بعد از هر ویرایش ادمین روی داده‌های عمومی (دوره، دپارتمان، تخفیف، تنظیمات) باید `cacheDel(PUBLIC_SITE_CACHE_KEY)` صدا زده شود تا تغییر زودتر دیده شود. کش با ری‌استارت سرور خالی می‌شود.

### ۵.۴) ابزارها — `src/lib/utils.js`

- `ApiError(status, message)`: خطای استاندارد با پیام فارسی؛ هندلر سراسری آن را به `{ message, details? }` تبدیل می‌کند.
- `asyncHandler(fn)`: روت‌های async را می‌پیچد تا خطا به هندلر سراسری برسد؛ بدون آن سرور هنگ می‌کند.
- `slugify`، `parseId`، `finalPrice` (قیمت نهایی دوره با تخفیف)، `publicCourse` (شکل عمومی دوره برای سایت)، `normalizePhone` (تبدیل ارقام فارسی/عربی به انگلیسی).

### ۵.۵) میدل‌ورها (`src/middleware/`)

- `auth.js` — احراز **ادمین**: `signToken`، `requireAuth` (توکن JWT معتبر + کاربر فعال)، `requireRole(...roles)`، `revokeToken` (توکن‌های revoke‌شده در کش نگه داشته می‌شوند).
- `studentAuth.js` — احراز **دانشجو**: `signStudentToken` با claim جدا (`kind: 'student'`)، `requireStudent`، `optionalStudent` (اگر توکن بود دانشجو را وصل می‌کند، وگرنه رد نمی‌شود — برای ثبت لید)، `revokeStudentToken`. **توکن ادمین و دانشجو به‌هیچ‌وجه قابل جایگزینی نیستند.**
- `validate.js` — `validate(schema)`: بدنه را با اسکیمای Zod پارس می‌کند؛ خطاها با پیام فارسی برمی‌گردند.
- `error.js` — `notFoundHandler` و `errorHandler` سراسری.

---

## ۶) API — جدول اندپوینت‌ها

همه زیر `/api` هستند. بدنه‌ها JSON و پاسخ‌ها (در موفقیت و خطا) فارسی‌اند.
الگوی رایج روت‌ها: `validate(schema)` ← `asyncHandler(...)` ← در خطا `throw new ApiError(status, 'پیام فارسی')`.

### عمومی (`routes/public.js` — بدون ورود)

| مسیر | متد | توضیح |
|---|---|---|
| `/public/site` | GET | کل محتوای سایت: `{ settings, departments, courses, workshops }` (کش ۱۲۰ ثانیه سرور + ۳۰ ثانیه مرورگر) |
| `/public/courses/:slug` | GET | جزئیات یک دوره + کدهای تخفیف فعالش + دپارتمانش |
| `/public/discounts/:code?courseId=` | GET | بررسی اعتبار کد تخفیف (آنی، سمت فرم) |
| `/public/leads` | POST | ثبت درخواست مشاوره — بدنه: `{ fullName, phone, departmentText?, courseSlug?, message?, discountCode? }`؛ اگر هدر توکن دانشجو باشد لید به حسابش وصل می‌شود. ریت‌لیمیت: ۱۵ تا در ۱۰ دقیقه. کد تخفیف نامعتبر کل درخواست را رد می‌کند |

### دانشجو (`routes/students.js` — مانت روی `/api/student`)

| مسیر | متد | نیاز به ورود | توضیح |
|---|---|---|---|
| `/student/register` | POST | نه | `{ fullName, phone, email?, password }` (رمز حداقل ۶ کاراکتر) ← `201 { token, student }` |
| `/student/login` | POST | نه | `{ phone, password }` ← `{ token, student }` |
| `/student/me` | GET | بله | دانشجوی جاری |
| `/student/logout` | POST | بله | توکن را revoke می‌کند |
| `/student/profile` | GET | بله | `{ student, requests, enrolledCourses }` |
| `/student/profile` | PATCH | بله | ویرایش نام و ایمیل |
| `/student/password` | PATCH | بله | `{ currentPassword, newPassword }` |

نکته: هنگام ثبت‌نام/ورود دانشجو، لیدهایی که قبلاً با همان شماره موبایل ثبت شده‌اند به حسابش وصل می‌شوند (`claimLeadsByPhone`).

### ادمین (همه با `requireAuth` و عمدتاً `requireRole`)

| فایل روت | مسیر پایه | کارها |
|---|---|---|
| `routes/auth.js` | `/api/auth` | لاگین ادمین، پروفایل خودم، خروج، تغییر رمز |
| `routes/users.js` | `/api/users` | CRUD کاربران پنل |
| `routes/departments.js` | `/api/departments` | CRUD دپارتمان‌ها |
| `routes/courses.js` | `/api/courses` | CRUD دوره‌ها/ورکشاپ‌ها (+ نرمال‌سازی ترتیب) |
| `routes/discounts.js` | `/api/discounts` | CRUD کدهای تخفیف |
| `routes/leads.js` | `/api/leads` | لیست و جزئیات درخواست‌ها، تغییر وضعیت/انتساب، حذف |
| `routes/settings.js` | `/api/settings` | خواندن و ویرایش تنظیمات سایت |
| `routes/dashboard.js` | `/api/dashboard` | آمار داشبورد پنل |
| `routes/uploads.js` | `/api/uploads` | آپلود عکس (`multipart` با فیلد `file`) |

سلامتی سرور: `GET /api/health` ← `{ ok: true, database: 'json', cache: 'memory' }`.

---

## ۷) کانفیگ و متغیرهای محیطی (`src/config.js`)

همه از Environment خوانده می‌شوند و در `docker-compose.yml` هم ست شده‌اند:

| متغیر | پیش‌فرض | توضیح |
|---|---|---|
| `PORT` | `3000` | پورت سرور |
| `JWT_SECRET` | مقدار ناامن توسعه | **در production حتماً عوض شود** |
| `JWT_EXPIRES_IN` | `12h` | اعتبار توکن |
| `DATA_FILE` | `./data/db.json` | مسیر فایل دیتابیس |
| `SITE_DIR` | `../site/dist` | خروجی بیلد سایت عمومی |
| `ADMIN_DIR` | `../admin/dist` | خروجی بیلد پنل ادمین |
| `PUBLIC_DIR` | `../web` | عکس‌های استاتیک (`/site-images`) |
| `UPLOAD_DIR` | `./uploads` | پوشه آپلودها |
| `ADMIN_ORIGIN` | `*` | مبدأ مجاز CORS |
| `NODE_ENV` | — | اگر `production` باشد لاگ به فرمت combined می‌رود |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | ایمیل/رمز پیش‌فرض در compose | حساب ادمین اولیه هنگام سید؛ **در production عوض شود** |
| `API_RATE_LIMIT` | `300` در دقیقه | سقف ریت‌لیمیت سراسری API |

برای اجرای بدون Docker می‌توانی `backend/.env` بسازی (dotenv خوانده می‌شود). سکرت را هرگز داخل کد هاردکد یا کامیت نکن.

---

## ۸) مدل داده (کالکشن‌های `db.json`)

پیش‌فرض‌های هر کالکشن در `COLLECTIONS`/`DEFAULTS` فایل `lib/store.js` تعریف شده‌اند. خلاصه‌ی مهم‌ترین فیلدها:

- `students`: `fullName`، `phone` (یکتا)، `email` (یکتا، nullable)، `passwordHash` — **هرگز نباید به فرانت برگردد** (از شکل عمومی `publicStudent` استفاده می‌شود).
- `leads` (درخواست‌های مشاوره): `fullName`، `phone`، `departmentText` (عنوان دپارتمان به‌صورت متن)، `message`، `courseId`، `discountId`، `studentId`، `status` (یکی از `NEW`، `CONTACTED`، `ENROLLED`، `REJECTED`)، `adminNote`، `assignedToId`.
- `courses`: `title`، `slug` (یکتا)، `type` (`COURSE` یا `WORKSHOP`)، `departmentId`، `summary`، `description`، `curriculum` (آرایه سرفصل)، `image`، `price`، `discountPercent`، `durationText`، `scheduleText`، `capacity`، `isActive`، `isFeatured`، `sortOrder`.
- `departments`: `title`، `slug` (یکتا)، `description`، `image`، `sortOrder`، `isActive`.
- `discounts`: `code` (یکتا، uppercase)، `title`، `courseId` (nullable یعنی عمومی)، `percent`، `maxUses` (nullable یعنی نامحدود)، `usedCount`، `startsAt`، `expiresAt`، `isActive`.
- `users` (ادمین‌ها): `email` (یکتا)، `passwordHash`، `role` (`ADMIN`/`STAFF`)، `isActive`.
- `settings`: آبجکت key-value تنظیمات سایت (تلفن، ایمیل، توضیحات و...).

رابطه‌ها با id عددی نگهداری می‌شوند؛ فرانت معمولاً slug و title را از `/api/public/site` می‌گیرد (`departmentSlug` روی هر دوره از روی `departmentId` ساخته می‌شود).

---

## ۹) اجرا و بیلد

### با Docker (روش اصلی و production)

```powershell
docker compose up -d --build   # بیلد فرانت‌ها + بک‌اند و بالا آمدن روی پورت 3000
docker logs naghshnamak-app --tail 30
docker compose down            # توقف (دیتا در volumeهای app_data و app_uploads می‌ماند)
```

- سایت: `http://localhost:3000` — پنل ادمین: `http://localhost:3000/admin`
- متغیرهای محیطی Docker در `docker-compose.yml` تعریف شده‌اند (از جمله `JWT_SECRET` و حساب ادمین اولیه).

### توسعه بدون Docker

```powershell
# ترمینال ۱ — بک‌اند
cd backend
npm install
npm run dev          # node --watch روی پورت 3000

# ترمینال ۲ — فرانت سایت
cd site
npm install
npm run dev          # Vite روی پورت 5174؛ /api و /uploads به پورت 3000 پراکسی می‌شوند
```

- سید اولیه دیتای خالی: `cd backend; npm run seed` (یا سرور خودش هنگام خالی‌بودن دیتابیس سید می‌کند).
- **هشدار:** `db.json` را وسط اجرا دستی ویرایش نکن؛ تغییرات فقط از طریق API/store انجام شود.

### چک نهایی قبل از تحویل هر تغییر

1. فرانت: `cd site; npm run build` باید بدون خطا تمام شود.
2. بک‌اند: `node --check backend/src/server.js` (و فایل تغییرکرده) + نگاه به لاگ Docker.
3. استقرار: `docker compose up -d --build` و تست مسیرها با `curl.exe -s -o NUL -w "%{http_code}" http://localhost:3000/login` (و بقیه مسیرها) — انتظار: `200`.
4. تست API: `curl.exe http://localhost:3000/api/health`
5. اگر کاربر نسخه قدیمی دید، مشکل از کش مرورگر است: `Ctrl+F5`.

---

## ۱۰) قوانین کاری و دام‌های شناخته‌شده (از باگ‌های واقعی پروژه)

### قوانین

1. **اول این فایل، بعد تغییر.** اگر چیزی پیدا نکردی، با grep در کد دنبالش بگرد.
2. بعد از **جابه‌جایی هر فایل**، همه ایمپورت‌هایش را اصلاح کن و بیلد بگیر (توزیع پوشه‌ها در بخش ۳ آمده؛ مسیر نسبی را دقیق حساب کن).
3. هر **کلاس CSS جدید** در JSX باید در `site/src/styles.css` تعریف شود؛ رنگ از متغیر بگیر، نه مقدار ثابت.
4. در روت‌های بک‌اند: ولیدیشن با Zod + پیام فارسی، هندلر async با `asyncHandler`، خطا با `throw new ApiError(...)`، و بعد از هر تغییر دیتا `await saveDb()`.
5. بعد از ویرایش داده عمومی در پنل ادمین، `cacheDel(PUBLIC_SITE_CACHE_KEY)` را فراموش نکن.
6. رمز عبور فقط `bcryptjs` هش شود؛ `passwordHash` هرگز در پاسخ API نباشد (از شکل‌های عمومی استفاده کن).
7. توکن ادمین و دانشجو دو دنیای جدا هستند (`kind: 'student'`)؛ میدل‌ور اشتباه نزن.
8. سکرت‌ها فقط از Environment؛ هیچ مقدار واقعی را در کد یا کامیت نگذار.
9. شماره موبایل: نرمال‌سازی ارقام فارسی/عربی در اسکیمای Zod بک‌اند انجام می‌شود؛ سمت فرانت `dir="ltr"` و `inputMode="tel"` کافی است.
10. وسط کار باگ را با حدس اصلاح نکن: اول با grep/خواندن فایل، علت را پیدا کن، بعد دقیقاً همان را درست کن و با بیلد+Docker تأیید کن.

### دام‌های واقعی که قبلاً در پروژه اتفاق افتاده‌اند (تکرارشان نکن)

- منوی موبایل دکمه بازکننده نداشت و عملاً غیرقابل دسترس بود ← در هدر همیشه دکمه منو را نگه دار.
- کلاس‌های CSS استفاده‌شده ولی تعریف‌نشده (مثلاً استایل پروفایل) ← کلیت صفحه بی‌استایل می‌ماند؛ هر کلاس تازه را تعریف کن.
- `Link` در `ProfilePage` بدون ایمپورت استفاده شده بود و هنگام نمایش دوره ثبت‌نامی کرش می‌کرد ← بیلد Vite این خطای runtime را نمی‌گیرد؛ ایمپورت همه کامپوننت‌های استفاده‌شده را چک کن.
- مقایسه‌ی عنوان دپارتمان با slug دوره در فرم مشاوره ← اول عنوان را به دپارتمان resolve کن، بعد با slug فیلتر کن.
- `courseSlug` صفحه دوره به state فرم منتقل نمی‌شد و لید بدون دوره ثبت می‌شد ← پراپ و state فرم را هنگام ارسال یکی کن.
- لوگوی روشن (`logo.png`) روی پس‌زمینه تیره نامرئی بود ← لوگو بر اساس تم انتخاب شود؛ فوتر همیشه تیره است پس همیشه لوگوی تیره.
- اینپوت‌های ورود/ثبت‌نام تمام‌عرض بودند ← کارت احراز هویت سقف پهنا دارد (ورود ۴۲۰، ثبت‌نام ۵۸۰ پیکسل) و ثبت‌نام دو ستونه است.
- قفل‌کردن اسکرول بدنه هنگام بازشدن منو جا ماندن داشت ← دنبال چنین الگوهایی نگرد مگر با cleanup کامل.
- هوک‌ها بعد از `return` شرطی: در صفحات auth همه هوک‌ها **قبل** از returnهای شرطی‌اند؛ همان الگو را حفظ کن.

### دستورکارهای رایج (رسپی)

**افزودن صفحه جدید:**
1. کامپوننت را در `site/src/pages/` بساز (اگر صفحه حساسی است مثل auth، زیر `pages/auth/`).
2. در `site/src/App.jsx` مسیرش را اضافه کن (`lazy` برای صفحات غیرحیاتی).
3. اگر لینک منو می‌خواهد، در آرایه `LINKS` هدر با آیکون Lucide اضافه کن.
4. استایل‌های لازم را به `styles.css` اضافه کن ← بیلد ← Docker.

**افزودن اندپوینت جدید:**
1. در فایل روت مربوطه (`backend/src/routes/`) اسکیمای Zod و هندلر را با الگوی موجود بنویس؛ تغییر دیتا ← `await saveDb()` و در صورت نیاز `cacheDel`.
2. اگر فایل روت جدید است، در `backend/src/server.js` مانتش کن.
3. سمت فرانت در `site/src/lib/api.js` تابعش را اضافه و در صفحه مصرف کن.
4. `node --check` روی فایل، بعد `docker compose up -d --build` و لاگ را چک کن.

**تغییر رنگ/تم:**
فقط متغیرهای `:root` و `[data-theme='dark']` در `styles.css` را عوض کن؛ بقیه سایت خودکار به‌روزرسانی می‌شود.

...[truncated 12044 chars]