import { prisma } from "@/lib/db";

if (typeof window !== "undefined") {
  throw new Error("rate-limit.ts must only be used on the server.");
}

interface RateLimitBucket {
  timestamps: number[];
}

const WINDOW_MS = 60_000;
const MAX_MEMORY_BUCKETS = 1_000;
const buckets = new Map<string, RateLimitBucket>();

function pruneExpiredBuckets(cutoff: number): void {
  if (buckets.size <= MAX_MEMORY_BUCKETS) return;
  for (const [k, entry] of buckets.entries()) {
    const active = entry.timestamps.filter((ts) => ts > cutoff);
    if (active.length === 0) {
      buckets.delete(k);
    } else {
      entry.timestamps = active;
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Synchronous in-memory sliding-window rate limiter (used in tests & fallback).
 */
export function checkAiRateLimit(
  clientKey: string,
  limitPerMinute: number,
  now = Date.now(),
  windowMs = WINDOW_MS
): RateLimitResult {
  const cutoff = now - windowMs;
  pruneExpiredBuckets(cutoff);
  const bucket = buckets.get(clientKey) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= limitPerMinute) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    buckets.set(clientKey, bucket);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  bucket.timestamps.push(now);
  buckets.set(clientKey, bucket);

  return {
    allowed: true,
    remaining: Math.max(0, limitPerMinute - bucket.timestamps.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Shared PostgreSQL-backed rate limiter for serverless deployment.
 * Falls back gracefully to in-memory sliding window when DATABASE_URL is unset.
 */
export async function checkSharedRateLimit(params: {
  scope: "ai" | "lead";
  clientIp: string;
  limit: number;
  windowMs: number;
}): Promise<RateLimitResult> {
  const { scope, clientIp, limit, windowMs } = params;
  const key = `${scope}:${clientIp}`;

  if (!process.env.DATABASE_URL) {
    return checkAiRateLimit(key, limit, Date.now(), windowMs);
  }

  const now = new Date();
  const windowSlot = Math.floor(now.getTime() / windowMs);
  const dbKey = `${key}:${windowSlot}`;
  const expiresAt = new Date((windowSlot + 1) * windowMs);

  try {
    const record = await prisma.rateLimitCounter.upsert({
      where: { key: dbKey },
      create: {
        key: dbKey,
        count: 1,
        expiresAt,
      },
      update: {
        count: { increment: 1 },
      },
    });

    if (record.count > limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((expiresAt.getTime() - now.getTime()) / 1000)
      );
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - record.count),
      retryAfterSeconds: 0,
    };
  } catch {
    // Fallback to in-memory limiter if DB is momentarily unreachable
    return checkAiRateLimit(key, limit, Date.now(), windowMs);
  }
}

export function resetRateLimiterForTests(): void {
  buckets.clear();
}
