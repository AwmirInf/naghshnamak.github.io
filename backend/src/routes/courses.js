import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { ApiError, asyncHandler, parseId, slugify } from '../utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cacheDel, PUBLIC_SITE_CACHE_KEY } from '../redis.js';
import { normalizeCourseOrder } from '../course-order.js';

const router = Router();
router.use(requireAuth);

const curriculumGroupSchema = z.object({
  title: z.string().trim().min(1, 'عنوان سرفصل را وارد کنید').max(200),
  text: z.string().trim().max(4000).optional().or(z.literal('')),
  items: z.array(z.string().trim().min(1).max(600)).max(60).optional(),
});

const schema = z.object({
  slug: z.string().trim().optional(),
  title: z.string().trim().min(2, 'عنوان دوره را وارد کنید'),
  type: z.enum(['COURSE', 'WORKSHOP']).default('COURSE'),
  departmentId: z.coerce.number().int().positive().nullable().optional(),
  summary: z.string().trim().max(600).optional().or(z.literal('')),
  description: z.string().trim().optional().or(z.literal('')),
  curriculum: z.array(curriculumGroupSchema).max(40).optional(),
  image: z.string().trim().optional().or(z.literal('')),
  price: z.coerce.number().int().min(0).default(0),
  discountPercent: z.coerce.number().int().min(0).max(100).default(0),
  durationText: z.string().trim().max(200).optional().or(z.literal('')),
  scheduleText: z.string().trim().max(200).optional().or(z.literal('')),
  capacity: z.coerce.number().int().positive().nullable().optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

function cleanCurriculum(curriculum) {
  return (curriculum || []).map((group) => ({
    title: group.title,
    ...(group.text ? { text: group.text } : {}),
    ...(group.items?.length ? { items: group.items } : {}),
  }));
}

function normalize(body) {
  const data = {
    ...body,
    slug: slugify(body.slug || body.title),
    departmentId: body.departmentId || null,
    summary: body.summary || null,
    description: body.description || null,
    image: body.image || null,
    durationText: body.durationText || null,
    scheduleText: body.scheduleText || null,
    capacity: body.capacity || null,
  };
  if (body.curriculum !== undefined) {
    data.curriculum = cleanCurriculum(body.curriculum);
  }
  return data;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const type = req.query.type;
    const departmentId = req.query.departmentId ? Number(req.query.departmentId) : undefined;

    const courses = await prisma.course.findMany({
      where: {
        ...(type === 'COURSE' || type === 'WORKSHOP' ? { type } : {}),
        ...(departmentId ? { departmentId } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { slug: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        department: { select: { id: true, title: true, slug: true } },
        _count: { select: { leads: true, discounts: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { id: 'desc' }],
    });
    res.json({ courses });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const course = await prisma.course.findUnique({
      where: { id },
      include: { department: true, discounts: true },
    });
    if (!course) throw new ApiError(404, 'دوره یافت نشد');
    res.json({ course });
  }),
);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(schema),
  asyncHandler(async (req, res) => {
    const created = await prisma.course.create({ data: normalize(req.body) });
    await normalizeCourseOrder(prisma);
    const course = await prisma.course.findUnique({ where: { id: created.id } });
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.status(201).json({ course });
  }),
);

router.patch(
  '/:id',
  requireRole('ADMIN'),
  validate(schema.partial()),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = await prisma.course.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, 'دوره یافت نشد');

    const data = { ...req.body };
    if (data.slug || data.title) data.slug = slugify(data.slug || data.title);
    for (const field of ['summary', 'description', 'image', 'durationText', 'scheduleText']) {
      if (data[field] !== undefined) data[field] = data[field] || null;
    }
    if (data.departmentId !== undefined) data.departmentId = data.departmentId || null;
    if (data.capacity !== undefined) data.capacity = data.capacity || null;
    if (data.curriculum !== undefined) data.curriculum = cleanCurriculum(data.curriculum);

    const updated = await prisma.course.update({ where: { id }, data });
    await normalizeCourseOrder(prisma);
    const course = await prisma.course.findUnique({ where: { id: updated.id } });
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ course });
  }),
);

router.delete(
  '/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    await prisma.course.delete({ where: { id } });
    await normalizeCourseOrder(prisma);
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ ok: true });
  }),
);

export default router;
