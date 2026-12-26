import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function resolvePath(value, fallback) {
  const target = value || fallback;
  return path.isAbsolute(target) ? target : path.resolve(rootDir, target);
}

export const config = {
  port: Number(process.env.PORT || 3000),
  jwtSecret: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  // فایل دیتابیس JSON
  dataFile: resolvePath(process.env.DATA_FILE, './data/db.json'),
  // خروجی بیلد فرانت‌ها (در پروداکشن از همین سرور سرو می‌شن)
  siteDir: resolvePath(process.env.SITE_DIR, '../site/dist'),
  adminDir: resolvePath(process.env.ADMIN_DIR, '../admin/dist'),
  // عکس‌های استاتیک قدیمی سایت، زیر /site-images
  publicDir: resolvePath(process.env.PUBLIC_DIR, '../web'),
  uploadDir: resolvePath(process.env.UPLOAD_DIR, './uploads'),
  adminOrigin: process.env.ADMIN_ORIGIN || '*',
  isProduction: process.env.NODE_ENV === 'production',
};
