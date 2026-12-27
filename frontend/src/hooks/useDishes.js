import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import { cacheKeyFor, readCache, writeCache } from "../api/cache";

export function useDishes({ category, search, enabled = true } = {}) {
  const params = {};
  if (category) params.category = category;
  if (search) params.search = search;
  const cacheKey = cacheKeyFor("/dishes", JSON.stringify(params));
  const cachedAtMount = readCache(cacheKey);

  const [dishes, setDishes] = useState(() => cachedAtMount?.dishes ?? []);
  const [loading, setLoading] = useState(enabled && cachedAtMount === undefined);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    const requestParams = {};
    if (category) requestParams.category = category;
    if (search) requestParams.search = search;
    const cached = readCache(cacheKey);
    const background = cached !== undefined;
    if (background) {
      setDishes(cached.dishes ?? []);
      setLoading(false);
      setError(null);
    } else {
      setLoading(true);
    }
    try {
      const { data } = await api.get("/dishes", { params: requestParams });
      setDishes(data.dishes);
      writeCache(cacheKey, data);
      setError(null);
    } catch (err) {
      // Keep showing cached dishes when a background refresh fails.
      if (!background) {
        setError(err);
        setDishes([]);
      }
    } finally {
      if (!background) setLoading(false);
    }
  }, [category, search, cacheKey]);

  useEffect(() => {
    if (enabled) refetch();
  }, [enabled, refetch]);

  return { dishes, loading, error, refetch };
}
