import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { findById, findOne, update as dbUpdate, saveDb } from '../lib/store.js';
import { ApiError, asyncHandler } from '../lib/utils.js';
import { signToken, requireAuth, revokeToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'تلاش‌های ورود بیش از حد مجاز است، چند دقیقه بعد دوباره امتحان کنید' },
});

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('ایمیل معتبر نیست')
    .transform((value) => value.toLowerCase()),
  password: z.string().min(6, 'رمز عبور حداقل ۶ کاراکتر است'),
});

router.post(
  '/login',
  loginLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = findOne('users', (row) => row.email === email);
    if (!user || !user.isActive) throw new ApiError(401, 'ایمیل یا رمز عبور اشتباه است');

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new ApiError(401, 'ایمیل یا رمز عبور اشتباه است');

    res.json({
      token: signToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  }),
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post(
  '/logout',
  requireAuth,
  asyncHandler(async (req, res) => {
    await revokeToken(req.tokenPayload);
    res.json({ ok: true });
  }),
);

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'رمز فعلی را وارد کنید'),
  newPassword: z.string().min(8, 'رمز جدید حداقل ۸ کاراکتر باشد'),
});

router.patch(
  '/password',
  requireAuth,
  validate(passwordSchema),
  asyncHandler(async (req, res) => {
    const user = findById('users', req.user.id);
    const ok = await bcrypt.compare(req.body.currentPassword, user.passwordHash);
    if (!ok) throw new ApiError(400, 'رمز فعلی اشتباه است');

    const passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    dbUpdate('users', user.id, { passwordHash });
    await saveDb();
    res.json({ ok: true });
  }),
);

export default router;
