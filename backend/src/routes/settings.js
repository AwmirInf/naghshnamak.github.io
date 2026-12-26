import { Router } from 'express';
import { z } from 'zod';
import { getSettingsMap, setSettings, saveDb } from '../lib/store.js';
import { asyncHandler } from '../lib/utils.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cacheDel, PUBLIC_SITE_CACHE_KEY } from '../lib/cache.js';
import { PUBLIC_SETTING_KEYS } from './public.js';

const router = Router();
router.use(requireAuth);

export const ALL_SETTING_KEYS = [...PUBLIC_SETTING_KEYS, 'footer_text', 'about_text'];

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const settings = Object.fromEntries(ALL_SETTING_KEYS.map((key) => [key, getSettingsMap()[key]?.value ?? '']));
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
    setSettings(entries);
    await saveDb();
    cacheDel(PUBLIC_SITE_CACHE_KEY);
    res.json({ ok: true, updated: entries.length });
  }),
);

export default router;
