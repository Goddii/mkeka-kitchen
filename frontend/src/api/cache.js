// Browser cache for public read-only API responses.
// Cached data is shown at once on repeat visits, then refreshed in the background.

const PREFIX = "mkeka:cache:";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// Only these public endpoints are cached. Admin, auth and price/estimate calls are not.
const CACHEABLE_PATHS = new Set(["/dishes", "/packages", "/gallery", "/testimonials"]);

export function cacheKeyFor(path, paramsKey = "{}") {
  if (!CACHEABLE_PATHS.has(path)) return null;
  if (!paramsKey || paramsKey === "{}" || paramsKey === "null") return path;
  return `${path}?${paramsKey}`;
}

export function readCache(key) {
  if (!key) return undefined;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return undefined;
    const entry = JSON.parse(raw);
    if (!entry || typeof entry !== "object") return undefined;
    if (Date.now() - entry.savedAt > MAX_AGE_MS) return undefined;
    return entry.data;
  } catch {
    return undefined;
  }
}

export function writeCache(key, data) {
  if (!key) return;
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // Storage may be full or blocked (private mode). Caching is optional.
  }
}
