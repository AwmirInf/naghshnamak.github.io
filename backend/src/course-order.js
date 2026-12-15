/**
 * شماره‌گذاری مجدد ترتیب دوره‌ها و ورکشاپ‌ها از ۱ تا N بر اساس ترتیب فعلی.
 * ترتیب فعلی: sortOrder صعودی و در صورت تساوی، id نزولی (جدیدتر بالاتر).
 */
export async function normalizeCourseOrder(prisma, types = ['COURSE', 'WORKSHOP']) {
  for (const type of types) {
    const items = await prisma.course.findMany({
      where: { type },
      orderBy: [{ sortOrder: 'asc' }, { id: 'desc' }],
      select: { id: true, sortOrder: true },
    });

    const updates = items
      .map((item, index) => ({ id: item.id, sortOrder: index + 1, previous: item.sortOrder }))
      .filter((item) => item.previous !== item.sortOrder);

    if (!updates.length) continue;

    await prisma.$transaction(
      updates.map((item) =>
        prisma.course.update({ where: { id: item.id }, data: { sortOrder: item.sortOrder } }),
      ),
    );
  }
}
