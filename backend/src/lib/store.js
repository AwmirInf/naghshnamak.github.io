// دیتابیس JSON تک‌فایلی: کل دیتا در حافظه نگه داشته می‌شه و با هر تغییر، اتمیک روی دیسک نوشته می‌شه.
// فقط یک نمونه سرور (single instance) مجازه؛ دو پروسس روی یک فایل = خرابی دیتا.
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';
import { ApiError } from './utils.js';

const COLLECTIONS = ['users', 'students', 'departments', 'courses', 'discounts', 'leads'];

const DEFAULTS = {
  users: { phone: null, role: 'STAFF', isActive: true },
  students: { email: null },
  departments: { description: null, image: null, sortOrder: 0, isActive: true },
  courses: {
    type: 'COURSE',
    departmentId: null,
    summary: null,
    description: null,
    curriculum: [],
    image: null,
    price: 0,
    discountPercent: 0,
    durationText: null,
    scheduleText: null,
    capacity: null,
    isActive: true,
    isFeatured: false,
    sortOrder: 0,
  },
  discounts: {
    title: null,
    courseId: null,
    maxUses: null,
    usedCount: 0,
    startsAt: null,
    expiresAt: null,
    isActive: true,
  },
  leads: {
    departmentText: null,
    message: null,
    courseId: null,
    discountId: null,
    studentId: null,
    status: 'NEW',
    adminNote: null,
    assignedToId: null,
  },
};

// فیلدهایی که روی هر کالکشن باید یکتا باشند (معادل @unique در اسکیمای قبلی)
const UNIQUE_FIELDS = {
  users: ['email'],
  students: ['phone', 'email'],
  departments: ['slug'],
  courses: ['slug'],
  discounts: ['code'],
};

function emptyDb() {
  const db = { settings: {}, seq: {} };
  for (const name of COLLECTIONS) {
    db[name] = [];
    db.seq[name] = 0;
  }
  return db;
}

let db = emptyDb();
let loaded = false;
let saveQueue = Promise.resolve();

export async function loadDb() {
  const file = config.dataFile;
  await fs.mkdir(path.dirname(file), { recursive: true });

  let raw;
  try {
    raw = await fs.readFile(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      db = emptyDb();
      loaded = true;
      return { isNew: true };
    }
    throw err;
  }

  try {
    const parsed = JSON.parse(raw);
    db = { ...emptyDb(), ...parsed, seq: { ...emptyDb().seq, ...(parsed.seq || {}) } };
    for (const name of COLLECTIONS) {
      if (!Array.isArray(db[name])) db[name] = [];
      // seq رو از روی بزرگ‌ترین id موجود بازیابی کن تا بعد از ویرایش دستی فایل، تداخل id پیش نیاد
      const maxId = db[name].reduce((max, row) => Math.max(max, row.id || 0), 0);
      db.seq[name] = Math.max(db.seq[name], maxId);
    }
    if (!db.settings || typeof db.settings !== 'object') db.settings = {};
    loaded = true;
    return { isNew: false };
  } catch (err) {
    // فایل خراب رو نگه دار تا دستی قابل بازیابی باشه، بعد از نو شروع کن
    const backup = `${file}.corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    await fs.rename(file, backup).catch(() => {});
    console.error(`[store] db file is corrupt, moved to ${backup}: ${err.message}`);
    db = emptyDb();
    loaded = true;
    return { isNew: true };
  }
}

function ensureLoaded() {
  if (!loaded) throw new Error('[store] database is not loaded yet');
}

// نوشتن سریال و اتمیک: نوشتن در فایل موقت و بعد rename؛ فراخوانی‌های همزمان پشت یک صف اجرا می‌شن.
export function saveDb() {
  const run = async () => {
    const file = config.dataFile;
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tmp, file);
  };
  saveQueue = saveQueue.then(run, run);
  return saveQueue;
}

export function getDb() {
  return db;
}

export function all(collection) {
  ensureLoaded();
  return db[collection];
}

export function find(collection, predicate) {
  return all(collection).filter(predicate);
}

export function findOne(collection, predicate) {
  return all(collection).find(predicate) || null;
}

export function findById(collection, id) {
  return findOne(collection, (row) => row.id === id);
}

function checkUnique(collection, data, excludeId = null) {
  for (const field of UNIQUE_FIELDS[collection] || []) {
    if (data[field] === undefined || data[field] === null) continue;
    const clash = db[collection].find((row) => row[field] === data[field] && row.id !== excludeId);
    if (clash) {
      throw new ApiError(409, `مقدار «${field}» قبلا ثبت شده است`);
    }
  }
}

function cleanData(data) {
  return Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
}

export function insert(collection, data) {
  ensureLoaded();
  const clean = cleanData({ ...DEFAULTS[collection], ...data });
  checkUnique(collection, clean);
  const now = new Date().toISOString();
  const record = { id: ++db.seq[collection], ...clean, createdAt: now, updatedAt: now };
  db[collection].push(record);
  return record;
}

export function update(collection, id, data) {
  ensureLoaded();
  const index = db[collection].findIndex((row) => row.id === id);
  if (index === -1) throw new ApiError(404, 'موردی یافت نشد');
  const clean = cleanData(data);
  checkUnique(collection, clean, id);
  const record = { ...db[collection][index], ...clean, id, updatedAt: new Date().toISOString() };
  db[collection][index] = record;
  return record;
}

// حذف همراه با SetNull روی روابط (معادل onDelete: SetNull در اسکیمای قبلی)
export function remove(collection, id) {
  ensureLoaded();
  const index = db[collection].findIndex((row) => row.id === id);
  if (index === -1) throw new ApiError(404, 'موردی یافت نشد');
  db[collection].splice(index, 1);

  if (collection === 'users') {
    for (const lead of db.leads) if (lead.assignedToId === id) lead.assignedToId = null;
  } else if (collection === 'students') {
    for (const lead of db.leads) if (lead.studentId === id) lead.studentId = null;
  } else if (collection === 'departments') {
    for (const course of db.courses) if (course.departmentId === id) course.departmentId = null;
  } else if (collection === 'courses') {
    for (const lead of db.leads) if (lead.courseId === id) lead.courseId = null;
    for (const discount of db.discounts) if (discount.courseId === id) discount.courseId = null;
  } else if (collection === 'discounts') {
    for (const lead of db.leads) if (lead.discountId === id) lead.discountId = null;
  }
}

// تنظیمات به صورت آبجکت key -> value نگه داشته می‌شوند؛ خروجی گرفتن از آبجکت داخلی
export function getSettingsMap() {
  ensureLoaded();
  return db.settings;
}

export function setSettings(entries) {
  ensureLoaded();
  const now = new Date().toISOString();
  for (const [key, value] of entries) {
    db.settings[key] = { key, value, updatedAt: now };
  }
}

export function settingValue(key) {
  return db.settings[key]?.value ?? '';
}
