// کش درون‌حافظه‌ای سرور (جایگزین Redis). با ری‌استارت سرور پاک می‌شود؛
// تنها اثرش اینه که توکن logout‌شده بعد از ری‌استارت تا پایان اعتبارش دوباره معتبر می‌شه — قابل‌قبول برای این پروژه.
const entries = new Map();

export function cacheGet(key) {
  const entry = entries.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    entries.delete(key);
    return null;
  }
  return entry.value;
}

export function cacheSet(key, value, ttlSeconds = 120) {
  entries.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export function cacheDel(...keys) {
  for (const key of keys) entries.delete(key);
}

export function cacheDelPattern(pattern) {
  const regex = new RegExp(
    '^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$',
  );
  for (const key of entries.keys()) {
    if (regex.test(key)) entries.delete(key);
  }
}

export function cacheReset() {
  entries.clear();
}

export const PUBLIC_SITE_CACHE_KEY = 'public:site:v1';
