import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { ApiError, asyncHandler, parseId } from '../utils.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth);

const STATUSES = ['NEW', 'CONTACTED', 'ENROLLED', 'REJECTED'];

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const status = STATUSES.includes(String(req.query.status)) ? String(req.query.status) : undefined;
    const q = String(req.query.q || '').trim();
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);

    const where = {
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q } },
              { message: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        include: {
          course: { select: { id: true, title: true } },
          discount: { select: { id: true, code: true, percent: true } },
          assignedTo: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.lead.count({ where }),
    ]);

    res.json({ leads, total, page, limit, pages: Math.ceil(total / limit) || 1 });
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        course: { select: { id: true, title: true, price: true, discountPercent: true } },
        discount: true,
        assignedTo: { select: { id: true, name: true } },
      },
    });
    if (!lead) throw new ApiError(404, 'درخواست یافت نشد');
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
    const lead = await prisma.lead.update({
      where: { id },
      data: {
        ...(req.body.status !== undefined ? { status: req.body.status } : {}),
        ...(req.body.adminNote !== undefined ? { adminNote: req.body.adminNote || null } : {}),
        ...(req.body.assignedToId !== undefined
          ? { assignedToId: req.body.assignedToId || null }
          : {}),
      },
    });
    res.json({ lead });
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    await prisma.lead.delete({ where: { id } });
    res.json({ ok: true });
  }),
);

export default router;
