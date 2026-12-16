if (typeof window !== "undefined") {
  throw new Error("rate-limit.ts must only be used on the server.");
}

interface RateLimitBucket {
  timestamps: number[];
}

const WINDOW_MS = 60_000;
const buckets = new Map<string, RateLimitBucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Server-side sliding-window rate limiter keyed by client IP.
 */
export function checkAiRateLimit(
  clientKey: string,
  limitPerMinute: number,
  now = Date.now()
): RateLimitResult {
  const cutoff = now - WINDOW_MS;
  const bucket = buckets.get(clientKey) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= limitPerMinute) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + WINDOW_MS - now) / 1000)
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

export function resetRateLimiterForTests(): void {
  buckets.clear();
}
