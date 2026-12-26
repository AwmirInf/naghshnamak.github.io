import { Router } from 'express';
import { z } from 'zod';
import { all, findById, insert as dbInsert, update as dbUpdate, remove as dbRemove, saveDb } from '../lib/store.js';
import { ApiError, asyncHandler, parseId, slugify } from '../lib/utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cacheDel, PUBLIC_SITE_CACHE_KEY } from '../lib/cache.js';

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
    const departments = [...all('departments')]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
      .map((department) => ({
        ...department,
        _count: {
          courses: all('courses').filter((course) => course.departmentId === department.id).length,
        },
      }));
    res.json({ departments });
  }),
);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(schema),
  asyncHandler(async (req, res) => {
    const department = dbInsert('departments', normalize(req.body));
    await saveDb();
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.status(201).json({ department });
  }),
);

router.patch(
  '/:id',
  requireRole('ADMIN'),
  validate(schema.partial()),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = findById('departments', id);
    if (!existing) throw new ApiError(404, 'دپارتمان یافت نشد');

    const data = { ...req.body };
    if (data.slug || data.title) data.slug = slugify(data.slug || data.title);
    if (data.description !== undefined) data.description = data.description || null;
    if (data.image !== undefined) data.image = data.image || null;

    const department = dbUpdate('departments', id, data);
    await saveDb();
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ department });
  }),
);

router.delete(
  '/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    dbRemove('departments', id);
    await saveDb();
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ ok: true });
  }),
);

export default router;
