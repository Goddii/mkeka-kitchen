import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MapPin, Navigation, Loader2 } from "lucide-react";
import { api, apiError } from "../api/client";

export default function DriverSharePage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const [lastSent, setLastSent] = useState(null);
  const [sendError, setSendError] = useState("");
  const watchId = useRef(null);

  useEffect(() => {
    if (!token) {
      setError("Missing driver link. Ask your admin for a new link.");
      setLoading(false);
      return;
    }
    api
      .get("/driver/me", { params: { token } })
      .then((res) => setDriver(res.data.driver))
      .catch((err) => setError(apiError(err, "Driver link is not valid.")))
      .finally(() => setLoading(false));
  }, [token]);

  const sendLocation = async (position) => {
    try {
      await api.post("/driver/location", {
        token,
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
      setLastSent(new Date());
      setSendError("");
    } catch (err) {
      setSendError(apiError(err, "Could not send location."));
    }
  };

  const startSharing = () => {
    if (!navigator.geolocation) {
      setSendError("This phone does not support location sharing.");
      return;
    }
    setSharing(true);
    setSendError("");
    watchId.current = navigator.geolocation.watchPosition(
      sendLocation,
      (err) => {
        setSendError(err.message || "Location permission denied.");
        setSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  };

  const stopSharing = () => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setSharing(false);
  };

  useEffect(() => {
    return () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-cream">
        <Loader2 className="h-6 w-6 animate-spin text-stone" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-cream px-6 text-center">
        <MapPin className="h-10 w-10 text-danger" />
        <h1 className="mt-4 text-xl font-bold tracking-tight">Driver link problem</h1>
        <p className="mt-2 text-sm text-stone">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-cream px-5">
      <div className="card w-full max-w-sm p-7 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-field bg-gold/10 text-gold">
          <Navigation className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-bold tracking-tight">{driver?.name || "Driver"}</h1>
        <p className="mt-1 text-sm text-stone">
          {driver?.vehicle ? `${driver.vehicle} · ` : ""}
          {driver?.phone || ""}
        </p>

        <div className="mt-6">
          {!sharing ? (
            <button
              onClick={startSharing}
              className="flex w-full items-center justify-center gap-2 rounded-card bg-ink py-3.5 text-sm font-bold text-ivory transition-colors duration-150 hover:bg-ink/85 active:scale-[0.97]"
            >
              <MapPin className="h-4 w-4" /> Start sharing location
            </button>
          ) : (
            <button
              onClick={stopSharing}
              className="flex w-full items-center justify-center gap-2 rounded-card bg-danger py-3.5 text-sm font-bold text-white transition-colors duration-150 hover:bg-danger/85 active:scale-[0.97]"
            >
              Stop sharing
            </button>
          )}
        </div>

        {sharing && (
          <p className="mt-4 text-xs text-stone">
            {lastSent
              ? `Location sent ${lastSent.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
              : "Waiting for GPS fix..."}
          </p>
        )}
        {sendError && <p className="mt-3 text-xs text-danger">{sendError}</p>}

        <p className="mt-6 text-[11px] text-stone">
          Keep this page open while you deliver. Your admin can see your live location.
        </p>
      </div>
    </div>
  );
}
