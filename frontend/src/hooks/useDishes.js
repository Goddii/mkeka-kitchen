import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";

export function useDishes({ category, search, enabled = true } = {}) {
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (category) params.category = category;
      if (search) params.search = search;
      const { data } = await api.get("/dishes", { params });
      setDishes(data.dishes);
      setError(null);
    } catch (err) {
      setError(err);
      setDishes([]);
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    if (enabled) refetch();
  }, [enabled, refetch]);

  return { dishes, loading, error, refetch };
}
