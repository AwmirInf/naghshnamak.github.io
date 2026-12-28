// احراز هویت دانشجویان سایت (جدا از کارکنان پنل). توکن‌ها claim جدا دارن: kind='student'
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { findById } from '../lib/store.js';
import { ApiError, asyncHandler } from '../lib/utils.js';
import { cacheGet, cacheSet } from '../lib/cache.js';
import { revokeToken } from './auth.js';

export function signStudentToken(student) {
  return jwt.sign(
    { sub: String(student.id), kind: 'student', jti: crypto.randomUUID() },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );
}

function verifyStudentToken(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (payload.kind !== 'student') return null;
    return payload;
  } catch {
    return null;
  }
}

export const requireStudent = asyncHandler(async (req, _res, next) => {
  const payload = verifyStudentToken(req);
  if (!payload) throw new ApiError(401, 'برای ادامه باید وارد حساب شوید');

  const isDenied = payload.jti ? await cacheGet(`jwt:deny:${payload.jti}`) : false;
  if (payload.jti && isDenied) {
    throw new ApiError(401, 'نشست شما بسته شده است، دوباره وارد شوید');
  }

  const student = findById('students', Number(payload.sub));
  if (!student) throw new ApiError(401, 'حساب کاربری یافت نشد');

  req.student = { id: student.id, fullName: student.fullName, phone: student.phone, email: student.email };
  req.tokenPayload = payload;
  next();
});

// برای مسیرهای عمومی (مثل ثبت درخواست): اگر هدر معتبر دانشجویی بود وصلش می‌کنه، وگرنه بی‌صدا رد می‌شه
export function optionalStudent(req, _res, next) {
  const payload = verifyStudentToken(req);
  if (payload) {
    const isDenied = payload.jti ? cacheGet(`jwt:deny:${payload.jti}`) : false;
    if (!isDenied) {
      const student = findById('students', Number(payload.sub));
      if (student) {
        req.student = { id: student.id, fullName: student.fullName, phone: student.phone, email: student.email };
      }
    }
  }
  next();
}

export async function revokeStudentToken(payload) {
  await revokeToken(payload);
}
