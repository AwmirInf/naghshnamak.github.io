import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { curriculumBySlug } from './curriculum.js';
import { normalizeCourseOrder } from '../src/course-order.js';

const prisma = new PrismaClient();

const settings = {
  site_name: 'آموزشگاه فنی و حرفه‌ای نقش و نمک',
  site_slogan: 'نقشی بر تن، نمکی بر جان',
  site_description:
    'آموزش تخصصی و کاربردی در سه دپارتمان پوشاک، صنایع غذایی و صنایع دستی همراه با کارگاه عملی، پشتیبانی هنرجویان و مسیر ورود به بازار کار.',
  phone: '',
  email: '',
  address: '',
  instagram: '',
  telegram: '',
  whatsapp: '',
  work_hours: 'شنبه تا پنجشنبه، ۹ تا ۱۸',
  footer_text: 'تمامی حقوق برای آموزشگاه نقش و نمک محفوظ است.',
};

const departments = [
  {
    slug: 'pooshak',
    title: 'پوشاک',
    description: 'دوره‌های نازک‌دوزی، ضخیم‌دوزی، شلواردوزی، شومیز و پیراهن صنعتی و دوره خصوصی لباس مجلسی.',
    image: 'sewing-workshop.jpg',
    sortOrder: 1,
  },
  {
    slug: 'sanaye-ghazaei',
    title: 'صنایع غذایی',
    description: 'دوره جامع فینگرفود، سوسیس و کالباس خانگی و ورکشاپ‌های سینی مزه.',
    image: 'finger-food.jpg',
    sortOrder: 2,
  },
  {
    slug: 'sanaye-dasti',
    title: 'صنایع دستی',
    description: 'دوره‌های طراحی و نقاشی روی پارچه و گلدوزی سه‌بعدی (برزیلی).',
    image: 'persian-embroidery.jpg',
    sortOrder: 3,
  },
];

const courses = [
  // پوشاک
  {
    slug: 'nazok-doozi',
    title: 'نازک‌دوزی',
    departmentSlug: 'pooshak',
    summary:
      'انواع دامن (تنگ، فن، کلوش و نیم‌کلوش، ترک‌ها)، انواع آستین، انواع شلوار، یقه‌ها و کیمینو و رگلان.',
    description:
      'آموزش جامع نازک‌دوزی: انواع دامن، آستین، شلوار، یقه‌های تخت و پایه‌دار، کیمینو و رگلان همراه با کارگاه عملی.',
    image: 'nazok-doozi.jpeg',
    price: 0,
    discountPercent: 0,
    durationText: '۶ تا ۸ ماه',
    scheduleText: '۲ جلسه ۳ ساعته در هفته • پرداخت اقساطی',
    sortOrder: 1,
  },
  {
    slug: 'zokhim-doozi',
    title: 'ضخیم‌دوزی',
    departmentSlug: 'pooshak',
    summary: 'دامن چاکدار با آستر، جلیقه، پالتو بدون درز پهلو، آسترکشی و انواع جیب، شنل، بارونی و هودی.',
    description: 'آموزش تخصصی ضخیم‌دوزی ویژه پوشاک پاییزه و زمستانه همراه با کارگاه عملی.',
    image: 'zokhim-doozi.jpg',
    price: 0,
    durationText: '۶ تا ۸ ماه',
    scheduleText: '۲ جلسه ۳ ساعته در هفته • پرداخت اقساطی',
    sortOrder: 2,
  },
  {
    slug: 'shalvar-doozi',
    title: 'شلواردوزی',
    departmentSlug: 'pooshak',
    summary:
      'دوره تخصصی شلواردوزی: پیلی‌دار، دمپاگشاد، کارگو، مام‌فیت، بارداری و کمری/نقاب. آموزش فراتر از سرفصل‌های سازمان فنی‌وحرفه‌ای.',
    description:
      'دوره تخصصی ۳ ماهه شامل اندازه‌گیری و رسم الگو، رفع ایرادات اندامی، انواع جیب، مدل‌سازی نقاب و انواع کمری همراه با آمادگی آزمون فنی‌وحرفه‌ای.',
    image: 'shalvar-doozi.jpg',
    price: 15000000,
    discountPercent: 25,
    durationText: '۳ ماه • ۲۴ جلسه',
    scheduleText: 'هفته‌ای ۲ جلسه ۳ ساعته • روزهای فرد',
    sortOrder: 3,
    isFeatured: true,
  },
  {
    slug: 'shomiz-sanati',
    title: 'شومیز و پیراهن صنعتی زنانه و مردانه',
    departmentSlug: 'pooshak',
    summary:
      'الگوی پایه، مدل‌سازی انواع پیراهن، هودی و سویشرت کلاه‌دار، جیب، قاپک و آستین. دوره ۴ ماهه (۳۲ جلسه).',
    description:
      'دوره تخصصی الگوسازی و دوخت شومیز و پیراهن صنعتی با رویکرد صنعتی و کاربردی، سایزبندی و آمادگی تولید.',
    image: 'atelier.jpg',
    price: 35000000,
    discountPercent: 25,
    durationText: '۴ ماه • ۳۲ جلسه',
    scheduleText: 'هفته‌ای ۲ جلسه ۳ ساعته • روزهای فرد',
    sortOrder: 4,
    isFeatured: true,
  },
  {
    slug: 'lebas-majlesi',
    title: 'لباس مجلسی (خصوصی)',
    departmentSlug: 'pooshak',
    summary: 'برگزاری خصوصی با انتخاب مدل توافقی متناسب با سطح و هدف هنرجو و رزرو جلسه مشاوره اختصاصی.',
    description: 'دوره خصوصی لباس مجلسی؛ تمرکز کامل روی هدف هنرجو و توافق مستقیم بر مدل‌ها و جزئیات اجرایی.',
    image: 'lebas-majlesi.jpg',
    price: 0,
    durationText: 'خصوصی • توافقی',
    scheduleText: 'هماهنگی پس از جلسه مشاوره',
    sortOrder: 5,
  },
  {
    slug: 'yaghe-ebdaei',
    title: 'ورکشاپ یقه‌های ابداعی',
    type: 'WORKSHOP',
    departmentSlug: 'pooshak',
    summary: 'ورکشاپ ۲ روزه ۳ ساعته؛ روز اول طراحی و دوخت با متریال آموزشگاه، روز دوم تزیین یقه.',
    description:
      'برگزاری در دو روز سه ساعته با همراهی کامل آموزشگاه در تامین متریال روز اول و تمرکز بر تزیین یقه در روز دوم.',
    image: 'fabric-art.jpg',
    price: 0,
    durationText: '۲ روز • ۳ ساعته',
    scheduleText: 'روز اول دوخت • روز دوم تزیین',
    sortOrder: 1,
  },

  // صنایع غذایی
  {
    slug: 'finger-food',
    title: 'دوره جامع فینگرفود از مقدماتی تا پیشرفته',
    departmentSlug: 'sanaye-ghazaei',
    summary:
      'آموزش علمی از شناخت مواد اولیه، نان‌ها، سس‌ها و بیس‌های تخصصی تا تهیه فینگر سرد و گرم و آیتم‌های VIP؛ بیش از ۲۰ مدل + ۳ دسر.',
    description:
      'طراحی منو، دیزاین، قیمت‌گذاری، بسته‌بندی و اصول راه‌اندازی کسب‌وکار فینگرفود، همراه با رسپی استاندارد، جزوه و پشتیبانی. ظرفیت محدود ۸ نفر.',
    image: 'canapes.jpg',
    price: 0,
    capacity: 8,
    sortOrder: 10,
    isFeatured: true,
  },
  {
    slug: 'sosise-kalbas',
    title: 'دوره مقدماتی سوسیس و کالباس',
    departmentSlug: 'sanaye-ghazaei',
    summary: 'آموزش علمی تهیه بیش از ۱۲ مدل سوسیس و کالباس خانگی با رسپی استاندارد، جزوه و پشتیبانی.',
    description: 'از شناخت مواد اولیه و فرآورده‌های پروتئینی تا آمادگی ورود به بازار کار. ظرفیت محدود ۸ نفر.',
    image: 'salami.jpg',
    price: 12000000,
    capacity: 8,
    sortOrder: 11,
  },
  {
    slug: 'workshop-finger-food',
    title: 'ورکشاپ تخصصی فینگرفود و سینی مزه',
    type: 'WORKSHOP',
    departmentSlug: 'sanaye-ghazaei',
    summary: 'فینگرفودهای سرد و گرم، آیتم‌های VIP و چیدمان سینی مزه با رسپی استاندارد و جزوه جامع.',
    description: 'آشنایی با مواد اولیه، نان‌ها، بیس‌ها و سس‌ها؛ دیزاین، قیمت‌گذاری و اصول ارائه سینی مزه.',
    image: 'charcuterie.jpg',
    price: 0,
    capacity: 8,
    sortOrder: 2,
  },
  {
    slug: 'workshop-sini-maze',
    title: 'ورکشاپ سینی مزه مجلسی و دیزاین',
    type: 'WORKSHOP',
    departmentSlug: 'sanaye-ghazaei',
    summary: 'ترکیب مزه‌ها، سس‌ها، بیس‌ها و چیدمان حرفه‌ای سینی مزه برای مهمانی و سفارش‌گیری.',
    description: 'تمرکز بر ترکیب مزه‌ها و چیدمان حرفه‌ای سینی مزه.',
    image: 'charcuterie.jpg',
    price: 0,
    capacity: 8,
    sortOrder: 3,
  },
  {
    slug: 'workshop-finger-vip',
    title: 'ورکشاپ فینگرفود سرد، گرم و آیتم‌های VIP',
    type: 'WORKSHOP',
    departmentSlug: 'sanaye-ghazaei',
    summary: 'آموزش عملی آیتم‌های منتخب، سس‌ها و دسرهای مکمل همراه با جزوه و پشتیبانی.',
    description: 'آموزش عملی آیتم‌های منتخب VIP همراه با جزوه و پشتیبانی.',
    image: 'canapes.jpg',
    price: 0,
    capacity: 8,
    sortOrder: 4,
  },

  // صنایع دستی
  {
    slug: 'naghashi-parche',
    title: 'دوره جامع طراحی و نقاشی روی پارچه',
    departmentSlug: 'sanaye-dasti',
    summary:
      'کد استاندارد ۷۳/۱۸۴/۰۸۶/۰۵/۱۰۰۰/۱ • اصول رنگ، انتقال طرح، تکنیک‌های نقاشی و اجرای عملی روی پارچه.',
    description:
      'گروه شغلی صنایع دستی (دوخت‌های سنتی)؛ حداقل نمره عملی قبولی ۷۰ از ۱۰۰ و ارائه مدرک.',
    image: 'naghashi-parche.jpg',
    price: 0,
    sortOrder: 20,
  },
  {
    slug: 'goldoozi',
    title: 'دوره گلدوزی سه‌بعدی (برزیلی)',
    departmentSlug: 'sanaye-dasti',
    summary: 'شناخت ابزار، نخ‌ها و پارچه‌های مناسب و آموزش دوخت‌های حجمی و سه‌بعدی با پشتیبانی هنرجویان.',
    description: 'آموزش عملی و تخصصی گلدوزی سه‌بعدی (برزیلی) ویژه علاقه‌مندان به هنرهای دستی.',
    image: 'goldoozi.jpg',
    price: 0,
    sortOrder: 21,
  },
];

const discounts = [
  {
    code: 'NAGHSH10',
    title: 'تخفیف ۱۰٪ ثبت‌نام آنلاین',
    percent: 10,
    isActive: true,
  },
];

async function main() {
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({ where: { key }, create: { key, value }, update: {} });
  }

  const departmentIds = {};
  for (const department of departments) {
    const row = await prisma.department.upsert({
      where: { slug: department.slug },
      create: department,
      update: { title: department.title, image: department.image, sortOrder: department.sortOrder },
    });
    departmentIds[department.slug] = row.id;
  }

  for (const { departmentSlug, ...course } of courses) {
    const curriculum = curriculumBySlug[course.slug] || [];
    const existing = await prisma.course.findUnique({ where: { slug: course.slug } });

    if (!existing) {
      await prisma.course.create({
        data: { ...course, departmentId: departmentIds[departmentSlug], curriculum },
      });
      continue;
    }

    const data = { departmentId: departmentIds[departmentSlug] };
    const currentCurriculum = Array.isArray(existing.curriculum) ? existing.curriculum : [];
    if (currentCurriculum.length === 0 && curriculum.length > 0) {
      data.curriculum = curriculum;
    }
    await prisma.course.update({ where: { id: existing.id }, data });
  }

  await normalizeCourseOrder(prisma);

  for (const discount of discounts) {
    await prisma.discount.upsert({
      where: { code: discount.code },
      create: discount,
      update: {},
    });
  }

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@naghshnamak.ir';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        name: 'مدیر آموزشگاه',
        email: adminEmail,
        role: 'ADMIN',
        passwordHash: await bcrypt.hash(adminPassword, 10),
      },
    });
    console.log(`[seed] admin user created: ${adminEmail}`);
  } else {
    console.log(`[seed] admin user already exists: ${adminEmail}`);
  }

  console.log('[seed] done');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
