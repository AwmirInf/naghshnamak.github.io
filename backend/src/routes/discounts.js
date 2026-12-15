import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { ApiError, asyncHandler, parseId } from '../utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cacheDel, PUBLIC_SITE_CACHE_KEY } from '../redis.js';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  code: z.string().trim().min(2, 'کد تخفیف را وارد کنید').max(40),
  title: z.string().trim().max(120).optional().or(z.literal('')),
  percent: z.coerce.number().int().min(1, 'درصد تخفیف باید بین ۱ تا ۱۰۰ باشد').max(100),
  courseId: z.coerce.number().int().positive().nullable().optional(),
  maxUses: z.coerce.number().int().positive().nullable().optional(),
  startsAt: z.string().datetime().nullable().optional().or(z.literal('')),
  expiresAt: z.string().datetime().nullable().optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});

function buildData(body) {
  const data = {};
  if (body.code !== undefined) data.code = String(body.code).trim().toUpperCase();
  if (body.title !== undefined) data.title = body.title || null;
  if (body.percent !== undefined) data.percent = body.percent;
  if (body.courseId !== undefined) data.courseId = body.courseId || null;
  if (body.maxUses !== undefined) data.maxUses = body.maxUses || null;
  if (body.startsAt !== undefined) data.startsAt = body.startsAt ? new Date(body.startsAt) : null;
  if (body.expiresAt !== undefined) data.expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
  if (body.isActive !== undefined) data.isActive = body.isActive;
  return data;
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const discounts = await prisma.discount.findMany({
      include: {
        course: { select: { id: true, title: true } },
        _count: { select: { leads: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ discounts });
  }),
);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(schema),
  asyncHandler(async (req, res) => {
    const discount = await prisma.discount.create({ data: buildData(req.body) });
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.status(201).json({ discount });
  }),
);

router.patch(
  '/:id',
  requireRole('ADMIN'),
  validate(schema.partial()),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = await prisma.discount.findUnique({ where: { id } });
    if (!existing) throw new ApiError(404, 'کد تخفیف یافت نشد');

    const discount = await prisma.discount.update({ where: { id }, data: buildData(req.body) });
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ discount });
  }),
);

router.delete(
  '/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    await prisma.discount.delete({ where: { id } });
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ ok: true });
  }),
);

export default router;
