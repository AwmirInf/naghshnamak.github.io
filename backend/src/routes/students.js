import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  all,
  findById,
  findOne,
  insert as dbInsert,
  update as dbUpdate,
  saveDb,
} from '../lib/store.js';
import { ApiError, asyncHandler, normalizePhone } from '../lib/utils.js';
import { signStudentToken, requireStudent, revokeStudentToken } from '../middleware/studentAuth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'تلاش‌های ورود بیش از حد مجاز است، چند دقیقه بعد دوباره امتحان کنید' },
});

const phoneSchema = z
  .string()
  .trim()
  .transform((value) => normalizePhone(value))
  .refine((value) => /^09\d{9}$/.test(value), 'شماره موبایل معتبر نیست (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)');

function publicStudent(student) {
  return { id: student.id, fullName: student.fullName, phone: student.phone, email: student.email };
}

// درخواست‌های قبلی ثبت‌شده با همین شماره (بدون حساب) به حساب جدید وصل می‌شن
function claimLeadsByPhone(student) {
  for (const lead of all('leads')) {
    if (!lead.studentId && normalizePhone(lead.phone) === student.phone) {
      lead.studentId = student.id;
    }
  }
}

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'نام و نام خانوادگی را وارد کنید').max(120),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .email('ایمیل معتبر نیست')
    .transform((value) => value.toLowerCase())
    .optional()
    .or(z.literal('').transform(() => undefined)),
  password: z.string().min(6, 'رمز عبور حداقل ۶ کاراکتر باشد'),
});

router.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { fullName, phone, email, password } = req.body;
    if (findOne('students', (row) => row.phone === phone)) {
      throw new ApiError(409, 'با این شماره موبایل قبلاً حساب ساخته شده است؛ وارد شوید');
    }
    if (email && findOne('students', (row) => row.email === email)) {
      throw new ApiError(409, 'با این ایمیل قبلاً حساب ساخته شده است');
    }

    const student = dbInsert('students', {
      fullName,
      phone,
      email: email || null,
      passwordHash: await bcrypt.hash(password, 10),
    });
    claimLeadsByPhone(student);
    await saveDb();

    res.status(201).json({ token: signStudentToken(student), student: publicStudent(student) });
  }),
);

const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'رمز عبور را وارد کنید'),
});

router.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { phone, password } = req.body;
    const student = findOne('students', (row) => row.phone === phone);
    if (!student) throw new ApiError(401, 'شماره موبایل یا رمز عبور اشتباه است');

    const ok = await bcrypt.compare(password, student.passwordHash);
    if (!ok) throw new ApiError(401, 'شماره موبایل یا رمز عبور اشتباه است');

    claimLeadsByPhone(student);
    await saveDb();

    res.json({ token: signStudentToken(student), student: publicStudent(student) });
  }),
);

router.get('/me', requireStudent, (req, res) => {
  res.json({ student: req.student });
});

router.post(
  '/logout',
  requireStudent,
  asyncHandler(async (req, res) => {
    await revokeStudentToken(req.tokenPayload);
    res.json({ ok: true });
  }),
);

const STATUS_LABELS = { NEW: 'جدید', CONTACTED: 'در حال پیگیری', ENROLLED: 'ثبت‌نام قطعی', REJECTED: 'لغوشده' };

router.get(
  '/profile',
  requireStudent,
  asyncHandler(async (req, res) => {
    const student = findById('students', req.student.id);
    const myLeads = all('leads')
      .filter((lead) => lead.studentId === student.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const requests = myLeads.map((lead) => {
      const course = lead.courseId ? findById('courses', lead.courseId) : null;
      const discount = lead.discountId ? findById('discounts', lead.discountId) : null;
      return {
        id: lead.id,
        status: lead.status,
        statusLabel: STATUS_LABELS[lead.status] || lead.status,
        departmentText: lead.departmentText,
        message: lead.message,
        createdAt: lead.createdAt,
        course: course ? { id: course.id, title: course.title, slug: course.slug } : null,
        discount: discount ? { code: discount.code, percent: discount.percent } : null,
      };
    });

    const enrolledCourses = myLeads
      .filter((lead) => lead.status === 'ENROLLED' && lead.courseId)
      .map((lead) => findById('courses', lead.courseId))
      .filter(Boolean)
      .map((course) => ({ id: course.id, title: course.title, slug: course.slug, image: course.image }));

    res.json({ student: publicStudent(student), requests, enrolledCourses });
  }),
);

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'نام و نام خانوادگی را وارد کنید').max(120),
  email: z
    .string()
    .trim()
    .email('ایمیل معتبر نیست')
    .transform((value) => value.toLowerCase())
    .optional()
    .or(z.literal('').transform(() => undefined)),
});

router.patch(
  '/profile',
  requireStudent,
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const { fullName, email } = req.body;
    const updated = dbUpdate('students', req.student.id, {
      fullName,
      email: email === undefined ? req.student.email : email || null,
    });
    await saveDb();
    res.json({ student: publicStudent(updated) });
  }),
);

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'رمز فعلی را وارد کنید'),
  newPassword: z.string().min(6, 'رمز جدید حداقل ۶ کاراکتر باشد'),
});

router.patch(
  '/password',
  requireStudent,
  validate(passwordSchema),
  asyncHandler(async (req, res) => {
    const student = findById('students', req.student.id);
    const ok = await bcrypt.compare(req.body.currentPassword, student.passwordHash);
    if (!ok) throw new ApiError(400, 'رمز فعلی اشتباه است');

    dbUpdate('students', student.id, { passwordHash: await bcrypt.hash(req.body.newPassword, 10) });
    await saveDb();
    res.json({ ok: true });
  }),
);

export default router;
