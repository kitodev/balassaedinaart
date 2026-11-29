// A simple in-memory sliding-window limiter (valid for a single server process).
// With several instances, also limit at the reverse proxy level.

export type RateLimiterOptions = {
  /** Number of requests allowed within the window */
  limit: number;
  windowMs: number;
  /** For tests only: the source of time */
  now?: () => number;
};

export type RateLimitResult = { allowed: boolean; retryAfterMs: number };

const MAX_TRACKED_KEYS = 5_000;

export function createRateLimiter({ limit, windowMs, now = Date.now }: RateLimiterOptions) {
  const hits = new Map<string, number[]>();

  function recent(key: string, at: number): number[] {
    return (hits.get(key) ?? []).filter((time) => at - time < windowMs);
  }

  function purgeExpired(at: number) {
    for (const key of hits.keys()) {
      if (recent(key, at).length === 0) hits.delete(key);
    }
  }

  return {
    /** Registers a request and says whether it is allowed. */
    hit(key: string): RateLimitResult {
      const at = now();
      if (hits.size >= MAX_TRACKED_KEYS) purgeExpired(at);

      const times = recent(key, at);
      if (times.length >= limit) {
        hits.set(key, times);
        return { allowed: false, retryAfterMs: windowMs - (at - times[0]) };
      }
      hits.set(key, [...times, at]);
      return { allowed: true, retryAfterMs: 0 };
    },
    /** Resets the key's counter after a successful action. */
    reset(key: string) {
      hits.delete(key);
    },
  };
}

/** Identifier of the requesting client (first X-Forwarded-For element behind a reverse proxy). */
export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || "unknown";
}
