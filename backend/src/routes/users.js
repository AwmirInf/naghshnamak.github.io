import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { all, findById, insert as dbInsert, update as dbUpdate, remove as dbRemove, saveDb } from '../lib/store.js';
import { ApiError, asyncHandler, parseId } from '../lib/utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth, requireRole('ADMIN'));

function publicUser(user) {
  const { passwordHash, ...rest } = user;
  return {
    ...rest,
    _count: { assignedLeads: all('leads').filter((lead) => lead.assignedToId === user.id).length },
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const users = all('users')
      .filter(
        (user) =>
          !q ||
          user.name.toLowerCase().includes(q) ||
          user.email.toLowerCase().includes(q) ||
          (user.phone || '').includes(q),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(publicUser);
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
    const created = dbInsert('users', {
      ...data,
      phone: data.phone || null,
      passwordHash: await bcrypt.hash(password, 10),
    });
    await saveDb();
    res.status(201).json({ user: publicUser(created) });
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

    const updated = dbUpdate('users', id, {
      ...data,
      phone: data.phone || null,
      ...(password ? { passwordHash: await bcrypt.hash(password, 10) } : {}),
    });
    await saveDb();
    res.json({ user: publicUser(updated) });
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    if (id === req.user.id) throw new ApiError(400, 'نمی‌توانید حساب خودتان را حذف کنید');

    const target = findById('users', id);
    if (!target) throw new ApiError(404, 'کاربر یافت نشد');

    if (target.role === 'ADMIN') {
      const admins = all('users').filter((user) => user.role === 'ADMIN' && user.isActive).length;
      if (admins <= 1) throw new ApiError(400, 'حداقل یک مدیر فعال باید باقی بماند');
    }

    dbRemove('users', id);
    await saveDb();
    res.json({ ok: true });
  }),
);

export default router;
