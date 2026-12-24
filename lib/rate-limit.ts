const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const MAX_TRACKED_CLIENTS = 5_000;

type Bucket = {
  count: number;
  resetAt: number;
};

type GlobalWithRateLimit = typeof globalThis & {
  __cvshWaitlistRateLimit?: Map<string, Bucket>;
};

const globalWithRateLimit = globalThis as GlobalWithRateLimit;

function getBuckets(): Map<string, Bucket> {
  if (!globalWithRateLimit.__cvshWaitlistRateLimit) {
    globalWithRateLimit.__cvshWaitlistRateLimit = new Map();
  }
  return globalWithRateLimit.__cvshWaitlistRateLimit;
}

export function checkRateLimit(clientId: string): boolean {
  const now = Date.now();
  const buckets = getBuckets();

  if (buckets.size > MAX_TRACKED_CLIENTS) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }

  const existing = buckets.get(clientId);
  if (!existing || existing.resetAt <= now) {
    buckets.set(clientId, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }

  if (existing.count >= MAX_REQUESTS) {
    return false;
  }

  existing.count += 1;
  return true;
}
