import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { asyncHandler } from '../utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cacheDel, PUBLIC_SITE_CACHE_KEY } from '../redis.js';
import { PUBLIC_SETTING_KEYS } from './public.js';

const router = Router();
router.use(requireAuth);

export const ALL_SETTING_KEYS = [...PUBLIC_SETTING_KEYS, 'footer_text', 'about_text'];

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const rows = await prisma.setting.findMany();
    const settings = Object.fromEntries(ALL_SETTING_KEYS.map((key) => [key, '']));
    for (const row of rows) settings[row.key] = row.value;
    res.json({ settings });
  }),
);

const settingsSchema = z.record(z.string());

router.put(
  '/',
  requireRole('ADMIN'),
  validate(settingsSchema),
  asyncHandler(async (req, res) => {
    const entries = Object.entries(req.body).filter(([key]) => ALL_SETTING_KEYS.includes(key));
    await prisma.$transaction(
      entries.map(([key, value]) =>
        prisma.setting.upsert({
          where: { key },
          create: { key, value },
          update: { value },
        }),
      ),
    );
    await cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ ok: true, updated: entries.length });
  }),
);

export default router;
