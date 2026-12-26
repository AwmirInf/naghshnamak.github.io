import { Router } from 'express';
import { all, findById } from '../lib/store.js';
import { asyncHandler, finalPrice } from '../lib/utils.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const courses = all('courses').filter((course) => course.type === 'COURSE').length;
    const workshops = all('courses').filter((course) => course.type === 'WORKSHOP').length;
    const departments = all('departments').length;
    const users = all('users').length;
    const activeDiscounts = all('discounts').filter((discount) => discount.isActive).length;
    const leadsTotal = all('leads').length;

    const leadsByStatus = { NEW: 0, CONTACTED: 0, ENROLLED: 0, REJECTED: 0 };
    for (const lead of all('leads')) {
      if (lead.status in leadsByStatus) leadsByStatus[lead.status] += 1;
    }

    const recentLeads = [...all('leads')]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map((lead) => {
        const course = lead.courseId ? findById('courses', lead.courseId) : null;
        return { ...lead, course: course ? { title: course.title } : null };
      });

    const topCourses = [...all('courses')]
      .map((course) => ({
        id: course.id,
        title: course.title,
        leads: all('leads').filter((lead) => lead.courseId === course.id).length,
      }))
      .sort((a, b) => b.leads - a.leads)
      .slice(0, 5);

    const potentialRevenue = all('leads')
      .filter((lead) => lead.status === 'ENROLLED')
      .reduce((sum, lead) => {
        const course = lead.courseId ? findById('courses', lead.courseId) : null;
        return sum + (course ? finalPrice(course.price, course.discountPercent) : 0);
      }, 0);

    res.json({
      counts: {
        courses,
        workshops,
        departments,
        users,
        activeDiscounts,
        leadsTotal,
        potentialRevenue,
      },
      leadsByStatus,
      recentLeads,
      topCourses,
    });
  }),
);

export default router;
