import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from '../db.js';
import { ApiError, asyncHandler } from '../utils.js';
import { cacheGet, cacheSet } from '../redis.js';

export function signToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role, jti: crypto.randomUUID() },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  );
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'برای ادامه باید وارد شوید');

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new ApiError(401, 'نشست شما منقضی شده است، دوباره وارد شوید');
  }

  if (payload.jti && (await cacheGet(`jwt:deny:${payload.jti}`))) {
    throw new ApiError(401, 'نشست شما بسته شده است، دوباره وارد شوید');
  }

  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
  if (!user || !user.isActive) throw new ApiError(401, 'حساب کاربری غیرفعال است');

  req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  req.tokenPayload = payload;
  next();
});

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'دسترسی شما به این بخش مجاز نیست'));
    }
    next();
  };
}

export async function revokeToken(payload, ttlSeconds = 60 * 60 * 12) {
  if (!payload?.jti) return;
  await cacheSet(`jwt:deny:${payload.jti}`, true, ttlSeconds);
}
