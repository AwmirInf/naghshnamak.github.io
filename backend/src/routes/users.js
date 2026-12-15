import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db.js';
import { ApiError, asyncHandler, parseId } from '../utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

const userSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
  _count: { select: { assignedLeads: true } },
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const users = await prisma.user.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q } },
            ],
          }
        : undefined,
      select: userSelect,
      orderBy: { createdAt: 'desc' },
    });
    res.json({ users });
  }),
);

const baseSchema = {
  name: z.string().trim().min(2, 'نام را وارد کنید'),
  email: z
    .string()
    .trim()
    .email('ایمیل معتبر نیست')
    .transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  role: z.enum(['ADMIN', 'STAFF']).default('STAFF'),
  isActive: z.boolean().default(true),
};

const createSchema = z.object({
  ...baseSchema,
  password: z.string().min(8, 'رمز عبور حداقل ۸ کاراکتر باشد'),
});

const updateSchema = z.object({
  ...baseSchema,
  password: z.union([z.string().min(8, 'رمز عبور حداقل ۸ کاراکتر باشد'), z.literal('')]).optional(),
});

router.post(
  '/',
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const { password, ...data } = req.body;
    const user = await prisma.user.create({
      data: {
        ...data,
        phone: data.phone || null,
        passwordHash: await bcrypt.hash(password, 10),
      },
      select: userSelect,
    });
    res.status(201).json({ user });
  }),
);

router.patch(
  '/:id',
  validate(updateSchema),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const { password, ...data } = req.body;

    if (id === req.user.id && (data.isActive === false || data.role !== 'ADMIN')) {
      throw new ApiError(400, 'نمی‌توانید دسترسی حساب خودتان را محدود کنید');
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...data,
        phone: data.phone || null,
        ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}),
      },
      select: userSelect,
    });
    res.json({ user });
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (id === req.user.id) throw new ApiError(400, 'نمی‌توانید حساب خودتان را حذف کنید');

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw new ApiError(404, 'کاربر یافت نشد');

    if (target.role === 'ADMIN') {
      const admins = await prisma.user.count({ where: { role: 'ADMIN', isActive: true } });
      if (admins <= 1) throw new ApiError(400, 'حداقل یک مدیر فعال باید باقی بماند');
    }

    await prisma.user.delete({ where: { id } });
    res.json({ ok: true });
  }),
);

export default router;
