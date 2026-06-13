/**
 * Rate Limiting (Upstash Redis)
 * Author: Mahbubur Rahman (facebook.com/mrlfb)
 */

import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

let redis: Redis | null = null;
function getRedis(): Redis | null {
  if (redis) return redis;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  redis = new Redis({ url, token });
  return redis;
}

// In-memory fallback
const memStore = new Map<string, { count: number; resetAt: number }>();

export async function rateLimit(
  key: string,
  limit = 60,
  windowMs = 60_000,
): Promise<{ success: boolean; remaining: number; reset: number }> {
  const r = getRedis();
  if (r) {
    const limiter = new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(limit, `${windowMs} ms`),
      analytics: true,
    });
    const res = await limiter.limit(key);
    return { success: res.success, remaining: res.remaining, reset: res.reset };
  }
  const now = Date.now();
  const entry = memStore.get(key);
  if (!entry || entry.resetAt < now) {
    memStore.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1, reset: now + windowMs };
  }
  if (entry.count >= limit) return { success: false, remaining: 0, reset: entry.resetAt };
  entry.count++;
  return { success: true, remaining: limit - entry.count, reset: entry.resetAt };
}
