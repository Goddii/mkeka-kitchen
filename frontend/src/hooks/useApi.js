import { useCallback, useEffect, useState } from "react";
import { api, apiError } from "../api/client";
import { cacheKeyFor, readCache, writeCache } from "../api/cache";

/**
 * GET a JSON endpoint and pick one key from the response.
 * Returns { data, loading, error, refetch }. `error` is a user-facing string.
 *
 * Public endpoints are cached in the browser. When cached data exists, it shows
 * at once with no loading state, and a background request refreshes it.
 */
export function useApi(path, { pick, params, enabled = true, initial = null } = {}) {
  const paramsKey = JSON.stringify(params || {});
  const cacheKey = cacheKeyFor(path, paramsKey);

  const [data, setData] = useState(() => {
    if (!enabled) return initial;
    const cached = readCache(cacheKey);
    if (cached === undefined) return initial;
    return pick ? cached[pick] : cached;
  });
  const [loading, setLoading] = useState(() => enabled && readCache(cacheKey) === undefined);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    const cached = readCache(cacheKey);
    const background = cached !== undefined;
    if (background) {
      // Use the cached value at once (also covers changed params/filters).
      setData(pick ? cached[pick] : cached);
      setLoading(false);
      setError(null);
    } else {
      setLoading(true);
    }
    try {
      const res = await api.get(path, { params: JSON.parse(paramsKey) });
      setData(pick ? res.data[pick] : res.data);
      writeCache(cacheKey, res.data);
      setError(null);
    } catch (err) {
      // Keep showing cached data when a background refresh fails.
      if (!background) setError(apiError(err, "Could not load this section."));
    } finally {
      if (!background) setLoading(false);
    }
  }, [path, pick, paramsKey, cacheKey]);

  useEffect(() => {
    if (enabled) refetch();
  }, [enabled, refetch]);

  return { data, loading, error, refetch };
}
