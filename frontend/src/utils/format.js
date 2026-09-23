/** Format a number as KES with comma grouping, e.g. formatKES(1250) -> "KES 1,250". */
export function formatKES(value) {
  const n = Number(value) || 0;
  return `KES ${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

/** Normalize a Kenyan phone for display: 0712 345 678 -> +254 712 345 678 */
export function formatPhone(raw) {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("254")) {
    return `+254 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  if (digits.length === 9) {
    return `+254 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return raw || "";
}

/**
 * Split a dish name for the hero's two-line treatment:
 * "Nyama Choma"        -> ["Nyama", "Choma"]
 * "Ugali & Sukuma Wiki" -> ["Ugali &", "Sukuma Wiki"]
 */
export function splitName(name) {
  const ampIndex = name.lastIndexOf("&");
  if (ampIndex !== -1 && ampIndex > 0) {
    return [name.slice(0, ampIndex + 1).trim(), name.slice(ampIndex + 1).trim()];
  }
  const spaceIndex = name.lastIndexOf(" ");
  if (spaceIndex === -1) return ["", name];
  return [name.slice(0, spaceIndex), name.slice(spaceIndex + 1)];
}

/** Format an ISO date (YYYY-MM-DD) as "Sat, 14 Nov 2026". */
export function formatDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Local YYYY-MM-DD for today + n days (used for date input bounds). */
export function isoDaysFromNow(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
