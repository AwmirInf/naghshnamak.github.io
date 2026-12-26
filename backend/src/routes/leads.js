import { Router } from 'express';
import { z } from 'zod';
import { all, findById, update as dbUpdate, remove as dbRemove, saveDb } from '../lib/store.js';
import { ApiError, asyncHandler, parseId } from '../lib/utils.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth);

const STATUSES = ['NEW', 'CONTACTED', 'ENROLLED', 'REJECTED'];

function courseSummary(lead) {
  const course = lead.courseId ? findById('courses', lead.courseId) : null;
  return course ? { id: course.id, title: course.title } : null;
}

function courseDetail(lead) {
  const course = lead.courseId ? findById('courses', lead.courseId) : null;
  return course
    ? { id: course.id, title: course.title, price: course.price, discountPercent: course.discountPercent }
    : null;
}

function discountSummary(lead) {
  const discount = lead.discountId ? findById('discounts', lead.discountId) : null;
  return discount ? { id: discount.id, code: discount.code, percent: discount.percent } : null;
}

function discountFull(lead) {
  return lead.discountId ? findById('discounts', lead.discountId) : null;
}

function studentSummary(lead) {
  const student = lead.studentId ? findById('students', lead.studentId) : null;
  return student ? { id: student.id, fullName: student.fullName, phone: student.phone } : null;
}

function assignee(lead) {
  const user = lead.assignedToId ? findById('users', lead.assignedToId) : null;
  return user ? { id: user.id, name: user.name } : null;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const status = STATUSES.includes(String(req.query.status)) ? String(req.query.status) : undefined;
    const q = String(req.query.q || '').trim();
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);

    const needle = q.toLowerCase();
    const filtered = all('leads')
      .filter((lead) => (status ? lead.status === status : true))
      .filter(
        (lead) =>
          !needle ||
          lead.fullName.toLowerCase().includes(needle) ||
          lead.phone.includes(q) ||
          (lead.message || '').toLowerCase().includes(needle),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const total = filtered.length;
    const leads = filtered
      .slice((page - 1) * limit, page * limit)
      .map((lead) => ({
        ...lead,
        course: courseSummary(lead),
        discount: discountSummary(lead),
        assignedTo: assignee(lead),
        student: studentSummary(lead),
      }));

    res.json({ leads, total, page, limit, pages: Math.ceil(total / limit) || 1 });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const found = findById('leads', id);
    if (!found) throw new ApiError(404, 'درخواست یافت نشد');
    const lead = {
      ...found,
      course: courseDetail(found),
      discount: discountFull(found),
      assignedTo: assignee(found),
      student: studentSummary(found),
    };
    res.json({ lead });
  }),
);

const updateSchema = z.object({
  status: z.enum(STATUSES).optional(),
  adminNote: z.string().max(2000).optional().or(z.literal('')),
  assignedToId: z.coerce.number().int().positive().nullable().optional(),
});

router.patch(
  '/:id',
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const lead = dbUpdate('leads', id, {
      ...(req.body.status !== undefined ? { status: req.body.status } : {}),
      ...(req.body.adminNote !== undefined ? { adminNote: req.body.adminNote || null } : {}),
      ...(req.body.assignedToId !== undefined
        ? { assignedToId: req.body.assignedToId || null }
        : {}),
    });
    await saveDb();
    res.json({ lead });
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    dbRemove('leads', id);
    await saveDb();
    res.json({ ok: true });
  }),
);

export default router;
