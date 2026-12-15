import { Prisma } from '@prisma/client';
import { ApiError } from '../utils.js';

export function notFoundHandler(req, res) {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ message: 'مسیر مورد نظر یافت نشد' });
  }
  return res.status(404).send('not found');
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const field = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'مقدار';
      return res.status(409).json({ message: `این ${field} قبلاً ثبت شده است` });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'رکورد مورد نظر یافت نشد' });
    }
    if (err.code === 'P2003') {
      return res.status(409).json({ message: 'این رکورد در جای دیگری استفاده شده و قابل حذف نیست' });
    }
  }

  if (err?.name === 'MulterError') {
    return res.status(400).json({ message: 'خطا در بارگذاری فایل', details: err.message });
  }

  console.error('[error]', err);
  return res.status(500).json({ message: 'خطای داخلی سرور' });
}
