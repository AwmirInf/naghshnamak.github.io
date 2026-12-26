import { Router } from 'express';
import { z } from 'zod';
import { all, findById, insert as dbInsert, update as dbUpdate, remove as dbRemove, saveDb } from '../lib/store.js';
import { ApiError, asyncHandler, parseId } from '../lib/utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cacheDel, PUBLIC_SITE_CACHE_KEY } from '../lib/cache.js';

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
  if (body.startsAt !== undefined) data.startsAt = body.startsAt ? new Date(body.startsAt).toISOString() : null;
  if (body.expiresAt !== undefined) data.expiresAt = body.expiresAt ? new Date(body.expiresAt).toISOString() : null;
  if (body.isActive !== undefined) data.isActive = body.isActive;
  return data;
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const discounts = [...all('discounts')]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((discount) => {
        const course = discount.courseId ? findById('courses', discount.courseId) : null;
        return {
          ...discount,
          course: course ? { id: course.id, title: course.title } : null,
          _count: { leads: all('leads').filter((lead) => lead.discountId === discount.id).length },
        };
      });
    res.json({ discounts });
  }),
);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(schema),
  asyncHandler(async (req, res) => {
    const discount = dbInsert('discounts', buildData(req.body));
    await saveDb();
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.status(201).json({ discount });
  }),
);

router.patch(
  '/:id',
  requireRole('ADMIN'),
  validate(schema.partial()),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = findById('discounts', id);
    if (!existing) throw new ApiError(404, 'کد تخفیف یافت نشد');

    const discount = dbUpdate('discounts', id, buildData(req.body));
    await saveDb();
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ discount });
  }),
);

router.delete(
  '/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    dbRemove('discounts', id);
    await saveDb();
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ ok: true });
  }),
);

export default router;
