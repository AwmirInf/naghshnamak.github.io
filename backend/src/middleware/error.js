import { ApiError } from '../lib/utils.js';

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

  // لایه JSON خودش خطای ApiError (409/404) پرت می‌کند؛ این پوشش احتیاطی برای کدهای قدیمی است
  if (err?.code === 'P2002') {
    return res.status(409).json({ message: 'این مقدار قبلاً ثبت شده است' });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ message: 'رکورد مورد نظر یافت نشد' });
  }

  if (err?.name === 'MulterError') {
    return res.status(400).json({ message: 'خطا در بارگذاری فایل', details: err.message });
  }

  console.error('[error]', err);
  return res.status(500).json({ message: 'خطای داخلی سرور' });
}
