// Client-side checks for the quote builder. The API re-validates everything.

export const PLAN_STEPS = [
  { key: "event", label: "Event" },
  { key: "guests", label: "Guests" },
  { key: "package", label: "Package" },
  { key: "extras", label: "Extras" },
  { key: "details", label: "Your details" },
];

const PHONE_RE = /^(\+?254|0)?[71]\d{8}$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const EMPTY_PLAN = {
  event_type: "",
  event_date: "",
  venue: "",
  zone: "",
  guests: "",
  service_style: "buffet",
  package_id: null,
  add_ons: [],
  name: "",
  phone: "",
  email: "",
  organisation: "",
  message: "",
};

export function isValidKenyanPhone(raw) {
  return PHONE_RE.test((raw || "").replace(/[\s-]/g, ""));
}

function daysFromToday(iso, today = new Date()) {
  const [y, m, d] = iso.split("-").map(Number);
  const target = Date.UTC(y, m - 1, d);
  const base = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - base) / 86400000);
}

/** Return { field: message } for the given step. Empty object means valid. */
export function validateStep(stepKey, form, { config, packages, available = true, today } = {}) {
  const errors = {};
  if (stepKey === "event") {
    if (!form.event_type) errors.event_type = "Choose the type of event.";
    if (!form.event_date) {
      errors.event_date = "Choose a date.";
    } else if (config) {
      const days = daysFromToday(form.event_date, today);
      if (days < config.min_days_ahead) errors.event_date = `Please book at least ${config.min_days_ahead} days ahead.`;
      else if (days > config.max_days_ahead) errors.event_date = "That date is more than a year away. Please call us.";
      else if (!available) errors.event_date = "That date is fully booked. Please pick another.";
    }
    if (!form.venue.trim()) errors.venue = "Tell us where the event is.";
    if (!form.zone) errors.zone = "Choose the area.";
  }
  if (stepKey === "guests") {
    const guests = Number(form.guests);
    if (!Number.isInteger(guests) || guests < 1) errors.guests = "Enter the number of guests.";
    else if (config && guests > config.max_guests) errors.guests = `For more than ${config.max_guests.toLocaleString()} guests, please call us.`;
    if (!form.service_style) errors.service_style = "Choose a service style.";
  }
  if (stepKey === "package") {
    const pkg = packages?.find((p) => p.id === form.package_id);
    if (!pkg) errors.package_id = "Choose a package.";
    else if (Number(form.guests) < pkg.min_guests) {
      errors.package_id = `${pkg.name} starts at ${pkg.min_guests} guests. Increase your guest count or choose another package.`;
    }
  }
  if (stepKey === "details") {
    if (!form.name.trim()) errors.name = "Your name is required.";
    if (!isValidKenyanPhone(form.phone)) errors.phone = "Enter a valid Kenyan number, e.g. 0712 345 678.";
    if (form.email && !EMAIL_RE.test(form.email)) errors.email = "Enter a valid email or leave it blank.";
  }
  return errors;
}

/** Inputs are complete enough to ask the API for an estimate. */
export function canEstimate(form, packages) {
  const pkg = packages?.find((p) => p.id === form.package_id);
  const guests = Number(form.guests);
  return Boolean(pkg && form.zone && form.service_style && Number.isInteger(guests) && guests >= pkg.min_guests);
}
