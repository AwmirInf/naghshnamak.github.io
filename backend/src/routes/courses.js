import { Router } from 'express';
import { z } from 'zod';
import { all, find, findById, insert as dbInsert, update as dbUpdate, remove as dbRemove } from '../lib/store.js';
import { ApiError, asyncHandler, parseId, slugify } from '../lib/utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cacheDel, PUBLIC_SITE_CACHE_KEY } from '../lib/cache.js';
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

    const needle = q.toLowerCase();
    const courses = all('courses')
      .filter((course) => (type === 'COURSE' || type === 'WORKSHOP' ? course.type === type : true))
      .filter((course) => (departmentId ? course.departmentId === departmentId : true))
      .filter(
        (course) =>
          !needle ||
          course.title.toLowerCase().includes(needle) ||
          course.slug.toLowerCase().includes(needle),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder || b.id - a.id)
      .map((course) => {
        const department = course.departmentId ? findById('departments', course.departmentId) : null;
        return {
          ...course,
          department: department ? { id: department.id, title: department.title, slug: department.slug } : null,
          _count: {
            leads: all('leads').filter((lead) => lead.courseId === course.id).length,
            discounts: all('discounts').filter((discount) => discount.courseId === course.id).length,
          },
        };
      });
    res.json({ courses });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const found = findById('courses', id);
    if (!found) throw new ApiError(404, 'دوره یافت نشد');
    const course = {
      ...found,
      department: found.departmentId ? findById('departments', found.departmentId) : null,
      discounts: find('discounts', (discount) => discount.courseId === found.id),
    };
    res.json({ course });
  }),
);

router.post(
  '/',
  requireRole('ADMIN'),
  validate(schema),
  asyncHandler(async (req, res) => {
    const created = dbInsert('courses', normalize(req.body));
    await normalizeCourseOrder();
    const course = findById('courses', created.id);
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.status(201).json({ course });
  }),
);

router.patch(
  '/:id',
  requireRole('ADMIN'),
  validate(schema.partial()),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const existing = findById('courses', id);
    if (!existing) throw new ApiError(404, 'دوره یافت نشد');

    const data = { ...req.body };
    if (data.slug || data.title) data.slug = slugify(data.slug || data.title);
    for (const field of ['summary', 'description', 'image', 'durationText', 'scheduleText']) {
      if (data[field] !== undefined) data[field] = data[field] || null;
    }
    if (data.departmentId !== undefined) data.departmentId = data.departmentId || null;
    if (data.capacity !== undefined) data.capacity = data.capacity || null;
    if (data.curriculum !== undefined) data.curriculum = cleanCurriculum(data.curriculum);

    const updated = dbUpdate('courses', id, data);
    await normalizeCourseOrder();
    const course = findById('courses', updated.id);
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ course });
  }),
);

router.delete(
  '/:id',
  requireRole('ADMIN'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    dbRemove('courses', id);
    await normalizeCourseOrder();
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ ok: true });
  }),
);

export default router;
