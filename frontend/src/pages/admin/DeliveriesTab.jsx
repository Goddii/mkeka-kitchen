import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";
import { Truck, Copy, Loader2, MapPin, Navigation } from "lucide-react";
import { api, apiError } from "../../api/client";
import { useApi } from "../../hooks/useApi";
import { useToast } from "../../components/Toast";
import { formatPhone } from "../../utils/format";

import "leaflet/dist/leaflet.css";

const NAIROBI = [-1.286389, 36.817223];

function makeIcon(color) {
  return L.divIcon({
    className: "",
    html: `<span style="display:block;width:14px;height:14px;border-radius:9999px;background:${color};border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,0.35)"></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

const driverIcon = makeIcon("#B8960E");
const orderIcon = makeIcon("#9F1239");
const pendingIcon = makeIcon("#1C1917");

function MapClickHandler({ enabled, onPick }) {
  useMapEvents({
    click(e) {
      if (enabled) onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function lastSeenLabel(value) {
  if (!value) return "Never";
  const date = new Date(value);
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  return date.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
}

export default function DeliveriesTab() {
  const { toast } = useToast();
  const { data: driversData, refetch: refetchDrivers } = useApi("/admin/drivers", {
    initial: { drivers: [] },
  });
  const { data: ordersData, refetch: refetchOrders } = useApi("/admin/orders", {
    initial: { orders: [] },
  });

  const drivers = driversData.drivers || [];
  const orders = ordersData.orders || [];

  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [pendingLat, setPendingLat] = useState(null);
  const [pendingLng, setPendingLng] = useState(null);
  const [assigning, setAssigning] = useState(false);

  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [driverVehicle, setDriverVehicle] = useState("");
  const [creating, setCreating] = useState(false);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId),
    [orders, selectedOrderId]
  );

  // Poll for fresh driver locations while this tab is open.
  useEffect(() => {
    const id = setInterval(() => {
      refetchDrivers();
    }, 10000);
    return () => clearInterval(id);
  }, [refetchDrivers]);

  const createDriver = async (e) => {
    e.preventDefault();
    if (!driverName.trim()) {
      toast("Driver name is required.", "error");
      return;
    }
    setCreating(true);
    try {
      await api.post("/admin/drivers", {
        name: driverName.trim(),
        phone: driverPhone.trim(),
        vehicle: driverVehicle.trim(),
      });
      toast("Driver added.");
      setDriverName("");
      setDriverPhone("");
      setDriverVehicle("");
      refetchDrivers();
    } catch (err) {
      toast(apiError(err, "Could not add the driver."), "error");
    } finally {
      setCreating(false);
    }
  };

  const assignDriver = async () => {
    if (!selectedOrderId) {
      toast("Select an order first.", "error");
      return;
    }
    setAssigning(true);
    try {
      const payload = { driver_id: selectedDriverId || null };
      if (pendingLat !== null && pendingLng !== null) {
        payload.lat = pendingLat;
        payload.lng = pendingLng;
      }
      await api.post(`/admin/orders/${selectedOrderId}/assign-driver`, payload);
      toast("Driver assigned.");
      setSelectedOrderId(null);
      setPendingLat(null);
      setPendingLng(null);
      refetchOrders();
      refetchDrivers();
    } catch (err) {
      toast(apiError(err, "Could not assign the driver."), "error");
    } finally {
      setAssigning(false);
    }
  };

  const removeDriver = async (driver) => {
    if (!window.confirm(`Remove driver "${driver.name}"?`)) return;
    try {
      await api.delete(`/admin/drivers/${driver.id}`);
      toast(`${driver.name} removed.`);
      refetchDrivers();
      refetchOrders();
    } catch (err) {
      toast(apiError(err, "Could not remove the driver."), "error");
    }
  };

  const toggleActive = async (driver) => {
    try {
      await api.put(`/admin/drivers/${driver.id}`, { is_active: !driver.is_active });
      refetchDrivers();
    } catch (err) {
      toast(apiError(err), "error");
    }
  };

  const copyLink = (text) => {
    navigator.clipboard?.writeText(text).then(
      () => toast("Link copied."),
      () => toast("Could not copy the link.", "error")
    );
  };

  const activeDeliveries = orders.filter((o) => o.driver_id && o.status !== "delivered");

  return (
    <div className="space-y-6">
      {/* Map */}
      <section className="card overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-stone">Live delivery map</h2>
            <p className="text-xs text-stone">
              Gold = driver · Red = delivery point · Black = selected point. Click the map to set a delivery point.
            </p>
          </div>
          <button
            onClick={() => {
              refetchDrivers();
              refetchOrders();
            }}
            className="inline-flex items-center gap-2 rounded-field px-3 py-1.5 text-xs font-semibold text-stone transition-colors duration-150 hover:bg-black/5 hover:text-ink active:scale-[0.98]"
          >
            <Navigation className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
        <div className="h-[420px] w-full">
          <MapContainer center={NAIROBI} zoom={12} style={{ height: "100%", width: "100%" }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickHandler
              enabled={!!selectedOrderId}
              onPick={(lat, lng) => {
                setPendingLat(lat);
                setPendingLng(lng);
              }}
            />
            {drivers.map((driver) =>
              driver.last_lat != null && driver.last_lng != null ? (
                <Marker key={`driver-${driver.id}`} position={[driver.last_lat, driver.last_lng]} icon={driverIcon}>
                  <Popup>
                    <strong>{driver.name}</strong>
                    <br />
                    {driver.vehicle || "Driver"}
                    <br />
                    Last seen: {lastSeenLabel(driver.last_seen_at)}
                  </Popup>
                </Marker>
              ) : null
            )}
            {orders.map((order) =>
              order.delivery_lat != null && order.delivery_lng != null ? (
                <Marker key={`order-${order.id}`} position={[order.delivery_lat, order.delivery_lng]} icon={orderIcon}>
                  <Popup>
                    Order #{order.id}
                    <br />
                    {order.guest_name || "Guest"}
                    <br />
                    {order.delivery_address || ""}
                  </Popup>
                </Marker>
              ) : null
            )}
            {pendingLat !== null && pendingLng !== null && (
              <Marker position={[pendingLat, pendingLng]} icon={pendingIcon}>
                <Popup>Selected delivery point</Popup>
              </Marker>
            )}
          </MapContainer>
        </div>
      </section>

      {/* Dispatch */}
      <section className="card p-5">
        <h2 className="text-sm font-semibold text-stone">Dispatch an order</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Order</span>
            <select
              className="field"
              value={selectedOrderId || ""}
              onChange={(e) => {
                const id = e.target.value ? Number(e.target.value) : null;
                setSelectedOrderId(id);
                const order = orders.find((o) => o.id === id);
                if (order?.delivery_lat != null && order?.delivery_lng != null) {
                  setPendingLat(order.delivery_lat);
                  setPendingLng(order.delivery_lng);
                }
              }}
            >
              <option value="">Select an order</option>
              {orders
                .filter((o) => o.status !== "delivered")
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    #{o.id} · {o.guest_name || "Guest"} · {o.status}
                  </option>
                ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Driver</span>
            <select
              className="field"
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
            >
              <option value="">Unassign</option>
              {drivers
                .filter((d) => d.is_active)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} {d.last_lat != null ? "· live" : ""}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-stone">
            {selectedOrder
              ? pendingLat !== null
                ? "Delivery point set. Click Assign."
                : "Click the map to set the delivery point."
              : "Select an order to begin."}
          </p>
          <button
            onClick={assignDriver}
            disabled={assigning || !selectedOrderId}
            className="inline-flex items-center gap-2 rounded-field bg-ink px-5 py-2.5 text-sm font-bold text-ivory transition-colors duration-150 hover:bg-ink/85 active:scale-[0.98] disabled:opacity-60"
          >
            {assigning && <Loader2 className="h-4 w-4 animate-spin" />}
            Assign driver
          </button>
        </div>
      </section>

      {/* Active deliveries */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-stone">Active deliveries</h2>
        {activeDeliveries.length === 0 ? (
          <p className="card p-6 text-center text-sm text-stone">No active deliveries.</p>
        ) : (
          <ul className="space-y-2">
            {activeDeliveries.map((order) => {
              const driver = drivers.find((d) => d.id === order.driver_id);
              return (
                <li key={order.id}>
                  <div className="card flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
                    <span className="w-20 text-sm font-semibold">#{order.id}</span>
                    <span className="flex-1 text-sm">
                      <span className="font-semibold">{order.guest_name || "Guest"}</span>
                      {" · "}
                      {order.status}
                      {driver ? (
                        <>
                          {" · "}
                          <span className="text-gold">{driver.name}</span>
                          {driver.last_lat != null ? ` · ${lastSeenLabel(driver.last_seen_at)}` : " · no location yet"}
                        </>
                      ) : (
                        " · no driver"
                      )}
                    </span>
                    <button
                      onClick={() => {
                        setSelectedOrderId(order.id);
                        if (order.delivery_lat != null && order.delivery_lng != null) {
                          setPendingLat(order.delivery_lat);
                          setPendingLng(order.delivery_lng);
                        }
                      }}
                      className="rounded-field bg-black/5 px-3 py-1.5 text-xs font-semibold transition-colors duration-150 hover:bg-black/10 active:scale-[0.98]"
                    >
                      Track
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Drivers */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-stone">Drivers</h2>
        <form onSubmit={createDriver} className="card mb-3 grid gap-3 p-4 sm:grid-cols-4">
          <input
            className="field"
            placeholder="Driver name"
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
          />
          <input
            className="field"
            placeholder="Phone"
            value={driverPhone}
            onChange={(e) => setDriverPhone(e.target.value)}
          />
          <input
            className="field"
            placeholder="Vehicle (e.g. bike)"
            value={driverVehicle}
            onChange={(e) => setDriverVehicle(e.target.value)}
          />
          <button
            disabled={creating}
            className="inline-flex items-center justify-center gap-2 rounded-field bg-ink px-4 py-2.5 text-sm font-bold text-ivory transition-colors duration-150 hover:bg-ink/85 active:scale-[0.98] disabled:opacity-60"
          >
            {creating && <Loader2 className="h-4 w-4 animate-spin" />}
            Add driver
          </button>
        </form>

        {drivers.length === 0 ? (
          <p className="card p-6 text-center text-sm text-stone">No drivers yet. Add one above.</p>
        ) : (
          <ul className="space-y-2">
            {drivers.map((driver) => {
              const link = `${window.location.origin}${driver.share_url}`;
              return (
                <li key={driver.id}>
                  <div className="card flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-field bg-gold/10 text-gold">
                      <Truck className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        {driver.name}{" "}
                        <span className={`text-xs ${driver.is_active ? "text-emerald-700" : "text-stone"}`}>
                          {driver.is_active ? "Active" : "Inactive"}
                        </span>
                      </p>
                      <p className="text-xs text-stone">
                        {driver.phone || "No phone"} · {driver.vehicle || "No vehicle"} ·{" "}
                        {driver.last_lat != null ? `Last seen ${lastSeenLabel(driver.last_seen_at)}` : "No location yet"}
                      </p>
                    </div>
                    <button
                      onClick={() => toggleActive(driver)}
                      className="rounded-field bg-black/5 px-3 py-1.5 text-xs font-semibold transition-colors duration-150 hover:bg-black/10 active:scale-[0.98]"
                    >
                      {driver.is_active ? "Set inactive" : "Set active"}
                    </button>
                    <button
                      onClick={() => copyLink(link)}
                      className="inline-flex items-center gap-1.5 rounded-field bg-black/5 px-3 py-1.5 text-xs font-semibold transition-colors duration-150 hover:bg-black/10 active:scale-[0.98]"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy link
                    </button>
                    <button
                      onClick={() => removeDriver(driver)}
                      className="rounded-field bg-danger/10 px-3 py-1.5 text-xs font-semibold text-danger transition-colors duration-150 hover:bg-danger hover:text-white active:scale-[0.98]"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
