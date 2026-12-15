import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../db.js';
import { ApiError, asyncHandler, finalPrice, publicCourse } from '../utils.js';
import { validate } from '../middleware/validate.js';
import { cacheGet, cacheSet, PUBLIC_SITE_CACHE_KEY } from '../redis.js';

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

async function getPublicSettings() {
  const rows = await prisma.setting.findMany({ where: { key: { in: PUBLIC_SETTING_KEYS } } });
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export async function buildSiteContent() {
  const [settings, departments, courses, workshops] = await Promise.all([
    getPublicSettings(),
    prisma.department.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    }),
    prisma.course.findMany({
      where: { isActive: true, type: 'COURSE' },
      include: { department: { select: { slug: true } } },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    }),
    prisma.course.findMany({
      where: { isActive: true, type: 'WORKSHOP' },
      include: { department: { select: { slug: true } } },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    }),
  ]);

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
    const cached = await cacheGet(PUBLIC_SITE_CACHE_KEY);
    if (cached) return res.json(cached);

    const content = await buildSiteContent();
    await cacheSet(PUBLIC_SITE_CACHE_KEY, content, 120);
    res.json(content);
  }),
);

export async function findValidDiscount(code, courseId) {
  if (!code) return null;
  const now = new Date();
  const discount = await prisma.discount.findUnique({ where: { code: String(code).trim().toUpperCase() } });
  if (!discount || !discount.isActive) return null;
  if (discount.startsAt && discount.startsAt > now) return null;
  if (discount.expiresAt && discount.expiresAt < now) return null;
  if (discount.maxUses !== null && discount.usedCount >= discount.maxUses) return null;
  if (discount.courseId && courseId && discount.courseId !== courseId) return null;
  return discount;
}

router.get(
  '/discounts/:code',
  asyncHandler(async (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const courseId = req.query.courseId ? Number(req.query.courseId) : undefined;
    const discount = await findValidDiscount(code, courseId);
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
    const course = await prisma.course.findFirst({
      where: { slug: req.params.slug, isActive: true },
      include: {
        department: { select: { slug: true, title: true } },
        discounts: {
          where: {
            isActive: true,
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
          select: { code: true, percent: true, expiresAt: true, maxUses: true, usedCount: true },
        },
      },
    });
    if (!course) throw new ApiError(404, 'دوره یافت نشد');

    res.json({
      course: {
        ...publicCourse(course),
        description: course.description,
        curriculum: Array.isArray(course.curriculum) ? course.curriculum : [],
        department: course.department,
        discounts: course.discounts.filter((d) => d.maxUses === null || d.usedCount < d.maxUses),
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
  validate(leadSchema),
  asyncHandler(async (req, res) => {
    const { fullName, phone, departmentText, message, courseSlug, discountCode } = req.body;

    const course = courseSlug
      ? await prisma.course.findFirst({ where: { slug: courseSlug, isActive: true } })
      : null;

    const discount = await findValidDiscount(discountCode, course?.id);

    const lead = await prisma.$transaction(async (tx) => {
      const created = await tx.lead.create({
        data: {
          fullName,
          phone,
          departmentText: departmentText || null,
          message: message || null,
          courseId: course?.id ?? null,
          discountId: discount?.id ?? null,
        },
      });
      if (discount) {
        await tx.discount.update({ where: { id: discount.id }, data: { usedCount: { increment: 1 } } });
      }
      return created;
    });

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
