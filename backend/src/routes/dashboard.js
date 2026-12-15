import { Router } from 'express';
import { prisma } from '../db.js';
import { asyncHandler, finalPrice } from '../utils.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [
      courses,
      workshops,
      departments,
      users,
      activeDiscounts,
      leadsTotal,
      leadsByStatusRaw,
      recentLeads,
      topCourses,
      enrolledLeads,
    ] = await Promise.all([
      prisma.course.count({ where: { type: 'COURSE' } }),
      prisma.course.count({ where: { type: 'WORKSHOP' } }),
      prisma.department.count(),
      prisma.user.count(),
      prisma.discount.count({ where: { isActive: true } }),
      prisma.lead.count(),
      prisma.lead.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.lead.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: { course: { select: { title: true } } },
      }),
      prisma.course.findMany({
        take: 5,
        include: { _count: { select: { leads: true } } },
        orderBy: { leads: { _count: 'desc' } },
      }),
      prisma.lead.findMany({
        where: { status: 'ENROLLED' },
        include: { course: { select: { price: true, discountPercent: true } } },
      }),
    ]);

    const leadsByStatus = { NEW: 0, CONTACTED: 0, ENROLLED: 0, REJECTED: 0 };
    for (const row of leadsByStatusRaw) leadsByStatus[row.status] = row._count._all;

    const potentialRevenue = enrolledLeads.reduce(
      (sum, lead) => sum + (lead.course ? finalPrice(lead.course.price, lead.course.discountPercent) : 0),
      0,
    );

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
      topCourses: topCourses.map((course) => ({
        id: course.id,
        title: course.title,
        leads: course._count.leads,
      })),
    });
  }),
);

export default router;
