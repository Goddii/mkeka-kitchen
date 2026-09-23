import { useCallback, useEffect, useState } from "react";
import { api, apiError } from "../api/client";

/**
 * GET a JSON endpoint and pick one key from the response.
 * Returns { data, loading, error, refetch }. `error` is a user-facing string.
 */
export function useApi(path, { pick, params, enabled = true, initial = null } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const paramsKey = JSON.stringify(params || {});

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(path, { params: JSON.parse(paramsKey) });
      setData(pick ? res.data[pick] : res.data);
      setError(null);
    } catch (err) {
      setError(apiError(err, "Could not load this section."));
    } finally {
      setLoading(false);
    }
  }, [path, pick, paramsKey]);

  useEffect(() => {
    if (enabled) refetch();
  }, [enabled, refetch]);

  return { data, loading, error, refetch };
}
