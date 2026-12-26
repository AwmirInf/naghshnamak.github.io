// پر کردن دیتابیس JSON از داده اولیه. سرور این رو فقط وقتی فایل db.json تازه ساخته شده صدا می‌زند؛
// اجرای دستی با `npm run seed` هم idempotentـه (چیز موجود رو دوباره نمی‌سازه).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { curriculumBySlug } from './curriculum.js';
import { seedSettings, seedDepartments, seedCourses, seedDiscounts } from './seed-data.js';
import { normalizeCourseOrder } from './course-order.js';
import { findOne, insert, update, getSettingsMap, setSettings, saveDb, loadDb } from './lib/store.js';

export async function seedAll() {
  const existingSettings = getSettingsMap();
  const missingSettings = Object.entries(seedSettings).filter(([key]) => !(key in existingSettings));
  if (missingSettings.length) setSettings(missingSettings);

  const departmentIds = {};
  for (const department of seedDepartments) {
    const existing = findOne('departments', (row) => row.slug === department.slug);
    if (!existing) {
      departmentIds[department.slug] = insert('departments', department).id;
    } else {
      departmentIds[department.slug] = existing.id;
      update('departments', existing.id, {
        title: department.title,
        image: department.image,
        sortOrder: department.sortOrder,
      });
    }
  }

  for (const { departmentSlug, ...course } of seedCourses) {
    const curriculum = curriculumBySlug[course.slug] || [];
    const existing = findOne('courses', (row) => row.slug === course.slug);
    if (!existing) {
      insert('courses', { ...course, departmentId: departmentIds[departmentSlug], curriculum });
      continue;
    }
    const data = { departmentId: departmentIds[departmentSlug] };
    if ((!existing.curriculum || existing.curriculum.length === 0) && curriculum.length > 0) {
      data.curriculum = curriculum;
    }
    update('courses', existing.id, data);
  }

  await normalizeCourseOrder();

  for (const discount of seedDiscounts) {
    if (!findOne('discounts', (row) => row.code === discount.code)) {
      insert('discounts', discount);
    }
  }

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@naghshnamak.ir';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
  if (!findOne('users', (row) => row.email === adminEmail)) {
    insert('users', {
      name: 'مدیر آموزشگاه',
      email: adminEmail,
      role: 'ADMIN',
      passwordHash: await bcrypt.hash(adminPassword, 10),
    });
    console.log(`[seed] admin user created: ${adminEmail}`);
  } else {
    console.log(`[seed] admin user already exists: ${adminEmail}`);
  }

  await saveDb();
  console.log('[seed] done');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  await loadDb();
  await seedAll();
}
