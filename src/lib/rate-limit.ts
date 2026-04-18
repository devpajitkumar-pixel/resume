const requestMap = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 15;

export function checkRateLimit(key: string) {
  const now = Date.now();
  const entry = requestMap.get(key);

  if (!entry || now > entry.resetAt) {
    requestMap.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= MAX_REQUESTS) {
    return { allowed: false, retryAfterMs: entry.resetAt - now };
  }

  entry.count += 1;
  requestMap.set(key, entry);
  return { allowed: true };
}
