import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { ApiError, asyncHandler, parseId, slugify } from '../utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cacheDel, PUBLIC_SITE_CACHE_KEY } from '../redis.js';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  slug: z.string().trim().optional(),
  title: z.string().trim().min(2, 'عنوان دپارتمان را وارد کنید'),
  description: z.string().trim().optional().or(z.literal('')),
  image: z.string().trim().optional().or(z.literal('')),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

function normalize(body) {
  return {
    ...body,
    slug: slugify(body.slug || body.title),
    description: body.description || null,
    image: body.image || null,
  };
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const departments = await prisma.department.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: { _count: { select: { courses: true } } },
    });
    res.json({ departments });
  }),
);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(schema),
  asyncHandler(async (req, res) => {
    const department = await prisma.department.create({ data: normalize(req.body) });
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.status(201).json({ department });
  }),
);

router.patch(
  '/:id',
  requireRole('ADMIN'),
  validate(schema.partial()),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, 'دپارتمان یافت نشد');

    const data = { ...req.body };
    if (data.slug || data.title) data.slug = slugify(data.slug || data.title);
    if (data.description !== undefined) data.description = data.description || null;
    if (data.image !== undefined) data.image = data.image || null;

    const department = await prisma.department.update({ where: { id }, data });
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ department });
  }),
);

router.delete(
  '/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    await prisma.department.delete({ where: { id } });
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ ok: true });
  }),
);

export default router;
