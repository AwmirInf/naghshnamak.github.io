import Redis from 'ioredis';
import { config } from './config.js';

let client = null;
let available = false;

export function connectRedis() {
  if (!config.redisUrl) {
    console.warn('[redis] REDIS_URL is not set, running without cache');
    return null;
  }

  client = new Redis(config.redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    retryStrategy: (times) => (times > 5 ? null : Math.min(times * 500, 3000)),
  });

  client.on('connect', () => {
    available = true;
    console.log('[redis] connected');
  });
  client.on('error', (err) => {
    if (available) console.warn('[redis] error:', err.message);
    available = false;
  });
  client.on('end', () => {
    available = false;
  });

  client.connect().catch((err) => {
    console.warn('[redis] could not connect, running without cache:', err.message);
  });

  return client;
}

export function isRedisAvailable() {
  return available && client !== null;
}

export async function cacheGet(key) {
  if (!isRedisAvailable()) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key, value, ttlSeconds = 120) {
  if (!isRedisAvailable()) return;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    /* cache failures should never break requests */
  }
}

export async function cacheDel(...keys) {
  if (!isRedisAvailable() || keys.length === 0) return;
  try {
    await client.del(...keys);
  } catch {
    /* ignore */
  }
}

export async function cacheDelPattern(pattern) {
  if (!isRedisAvailable()) return;
  try {
    const stream = client.scanStream({ match: pattern, count: 100 });
    const keys = [];
    for await (const batch of stream) keys.push(...batch);
    if (keys.length) await client.del(...keys);
  } catch {
    /* ignore */
  }
}

export async function disconnectRedis() {
  if (client) {
    try {
      await client.quit();
    } catch {
      client.disconnect();
    }
    client = null;
    available = false;
  }
}

export const PUBLIC_SITE_CACHE_KEY = 'public:site:v1';
