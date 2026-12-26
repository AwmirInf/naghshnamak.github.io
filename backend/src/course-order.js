import { all, saveDb } from './lib/store.js';

/**
 * نرمال‌سازی sortOrder دوره‌ها: برای هر نوع، ترتیب ۱ تا N بر اساس sortOrder فعلی و id نزولی.
 * در پایان کل دیتابیس ذخیره می‌شود، پس صدازدهنده لازم نیست جداگانه saveDb صدا بزند.
 */
export async function normalizeCourseOrder(types = ['COURSE', 'WORKSHOP']) {
  for (const type of types) {
    const items = all('courses')
      .filter((course) => course.type === type)
      .sort((a, b) => a.sortOrder - b.sortOrder || b.id - a.id);
    items.forEach((item, index) => {
      item.sortOrder = index + 1;
    });
  }
  await saveDb();
}
