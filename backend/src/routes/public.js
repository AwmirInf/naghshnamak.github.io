import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { all, find, findById, findOne, getSettingsMap, insert as dbInsert, update as dbUpdate, saveDb } from '../lib/store.js';
import { ApiError, asyncHandler, finalPrice, publicCourse } from '../lib/utils.js';
import { validate } from '../middleware/validate.js';
import { cacheGet, cacheSet, PUBLIC_SITE_CACHE_KEY } from '../lib/cache.js';
import { optionalStudent } from '../middleware/studentAuth.js';

const router = Router();

export const PUBLIC_SETTING_KEYS = [
  'site_name',
  'site_slogan',
  'site_description',
  'phone',
  'email',
  'address',
  'instagram',
  'telegram',
  'whatsapp',
  'work_hours',
];

function getPublicSettings() {
  const map = getSettingsMap();
  return Object.fromEntries(
    PUBLIC_SETTING_KEYS.filter((key) => map[key]).map((key) => [key, map[key].value]),
  );
}

function withDepartment(course) {
  const department = course.departmentId ? findById('departments', course.departmentId) : null;
  return { ...course, department: department ? { slug: department.slug } : null };
}

export function buildSiteContent() {
  const settings = getPublicSettings();
  const bySortThenId = (a, b) => a.sortOrder - b.sortOrder || a.id - b.id;
  const departments = all('departments')
    .filter((department) => department.isActive)
    .sort(bySortThenId);
  const courses = all('courses')
    .filter((course) => course.isActive && course.type === 'COURSE')
    .sort(bySortThenId)
    .map(withDepartment);
  const workshops = all('courses')
    .filter((course) => course.isActive && course.type === 'WORKSHOP')
    .sort(bySortThenId)
    .map(withDepartment);

  return {
    settings,
    departments: departments.map((department) => ({
      id: department.id,
      slug: department.slug,
      title: department.title,
      description: department.description,
      image: department.image,
    })),
    courses: courses.map(publicCourse),
    workshops: workshops.map(publicCourse),
  };
}

router.get(
  '/site',
  asyncHandler(async (_req, res) => {
    // سی ثانیه کش سمت مرورگر/پروکسی کافی است؛ ویرایش پنل حداکثر با همین فاصله دیده می‌شود
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    const cached = cacheGet(PUBLIC_SITE_CACHE_KEY);
    if (cached) return res.json(cached);

    const content = buildSiteContent();
    cacheSet(PUBLIC_SITE_CACHE_KEY, content, 120);
    res.json(content);
  }),
);

export function findValidDiscount(code, courseId) {
  if (!code) return null;
  const now = new Date();
  const discount = findOne('discounts', (row) => row.code === String(code).trim().toUpperCase());
  if (!discount || !discount.isActive) return null;
  if (discount.startsAt && new Date(discount.startsAt) > now) return null;
  if (discount.expiresAt && new Date(discount.expiresAt) < now) return null;
  if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) return null;
  if (discount.courseId && courseId && discount.courseId !== courseId) return null;
  return discount;
}

router.get(
  '/discounts/:code',
  asyncHandler(async (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const courseId = req.query.courseId ? Number(req.query.courseId) : undefined;
    const discount = findValidDiscount(code, courseId);
    if (!discount) throw new ApiError(404, 'کد تخفیف معتبر نیست یا منقضی شده است');
    res.json({
      discount: {
        code: discount.code,
        title: discount.title,
        percent: discount.percent,
        courseId: discount.courseId,
        expiresAt: discount.expiresAt,
      },
    });
  }),
);

router.get(
  '/courses/:slug',
  asyncHandler(async (req, res) => {
    const found = findOne('courses', (row) => row.slug === req.params.slug && row.isActive);
    if (!found) throw new ApiError(404, 'دوره یافت نشد');

    const department = found.departmentId ? findById('departments', found.departmentId) : null;
    const course = { ...found, department: department ? { slug: department.slug, title: department.title } : null };
    const now = new Date();
    const discounts = find(
      'discounts',
      (discount) =>
        discount.courseId === found.id &&
        discount.isActive &&
        (!discount.expiresAt || new Date(discount.expiresAt) > now),
    ).map((discount) => ({
      code: discount.code,
      percent: discount.percent,
      expiresAt: discount.expiresAt,
      maxUses: discount.maxUses,
      usedCount: discount.usedCount,
    }));

    res.json({
      course: {
        ...publicCourse(course),
        description: course.description,
        curriculum: Array.isArray(course.curriculum) ? course.curriculum : [],
        department: course.department,
        discounts: discounts.filter((d) => d.maxUses === null || d.usedCount < d.maxUses),
      },
    });
  }),
);

const leadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'تعداد درخواست‌ها زیاد است، لطفاً چند دقیقه بعد دوباره تلاش کنید' },
});

const leadSchema = z.object({
  fullName: z.string().trim().min(2, 'نام و نام خانوادگی را وارد کنید').max(120),
  phone: z
    .string()
    .trim()
    .transform((value) =>
      value
        .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
        .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))),
    )
    .refine((value) => /^[0-9+\-\s]{7,20}$/.test(value), 'شماره تماس معتبر نیست'),
  departmentText: z.string().trim().max(200).optional().or(z.literal('')),
  message: z.string().trim().max(2000).optional().or(z.literal('')),
  courseSlug: z.string().trim().max(120).optional().or(z.literal('')),
  discountCode: z.string().trim().max(40).optional().or(z.literal('')),
});

router.post(
  '/leads',
  leadLimiter,
  optionalStudent,
  validate(leadSchema),
  asyncHandler(async (req, res) => {
    const { fullName, phone, departmentText, message, courseSlug, discountCode } = req.body;

    const course = courseSlug
      ? findOne('courses', (row) => row.slug === courseSlug && row.isActive)
      : null;

    const discount = findValidDiscount(discountCode, course?.id);
    if (discountCode?.trim() && !discount) {
      throw new ApiError(400, 'کد تخفیف معتبر نیست یا منقضی شده است');
    }

    // این بخش تا قبل از saveDb هیچ await نداره، پس در عمل اتمیکه (معادل تراکنش قبلی)
    const lead = dbInsert('leads', {
      fullName,
      phone,
      departmentText: departmentText || null,
      message: message || null,
      courseId: course?.id ?? null,
      discountId: discount?.id ?? null,
      studentId: req.student?.id ?? null,
    });
    if (discount) {
      dbUpdate('discounts', discount.id, { usedCount: discount.usedCount + 1 });
    }
    await saveDb();

    res.status(201).json({
      ok: true,
      id: lead.id,
      message: 'درخواست شما ثبت شد، کارشناسان آموزشگاه به‌زودی با شما تماس می‌گیرند',
      discountPercent: discount?.percent ?? null,
      course: course
        ? { title: course.title, price: course.price, finalPrice: finalPrice(course.price, course.discountPercent) }
        : null,
    });
  }),
);

export default router;
