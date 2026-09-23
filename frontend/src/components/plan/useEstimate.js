import { useEffect, useState } from "react";
import { api, apiError } from "../../api/client";
import { canEstimate } from "./planValidation";

const DEBOUNCE_MS = 350;

/** Live server-side estimate, debounced while the user edits the plan. */
export function useEstimate(form, packages) {
  const [estimate, setEstimate] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const ready = canEstimate(form, packages);
  const key = JSON.stringify([form.package_id, form.guests, form.service_style, form.zone, form.add_ons]);

  useEffect(() => {
    if (!ready) {
      setEstimate(null);
      setError(null);
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post("/quotes/estimate", {
          package_id: form.package_id,
          guests: Number(form.guests),
          service_style: form.service_style,
          zone: form.zone,
          add_ons: form.add_ons,
        });
        if (!cancelled) {
          setEstimate(data.estimate);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(apiError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);

  return { estimate, error, loading };
}

/** Check a date against booked events. Returns true while unknown. */
export function useAvailability(date) {
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) {
      setAvailable(true);
      return undefined;
    }
    let cancelled = false;
    api
      .get("/availability", { params: { date } })
      .then(({ data }) => !cancelled && setAvailable(data.available))
      .catch(() => !cancelled && setAvailable(true));
    return () => {
      cancelled = true;
    };
  }, [date]);

  return available;
}
