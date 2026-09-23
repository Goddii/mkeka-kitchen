import { describe, expect, it } from "vitest";
import { EMPTY_PLAN, canEstimate, isValidKenyanPhone, validateStep } from "./planValidation";

const config = { min_days_ahead: 3, max_days_ahead: 365, max_guests: 2000 };
const packages = [{ id: 2, name: "Sherehe", min_guests: 50 }];
const today = new Date(2026, 0, 1);

describe("validateStep: event", () => {
  const valid = { ...EMPTY_PLAN, event_type: "wedding", event_date: "2026-02-01", venue: "Karen", zone: "metro" };

  it("accepts a complete event step", () => {
    expect(validateStep("event", valid, { config, today })).toEqual({});
  });

  it("requires every field", () => {
    const errors = validateStep("event", EMPTY_PLAN, { config, today });
    expect(Object.keys(errors).sort()).toEqual(["event_date", "event_type", "venue", "zone"]);
  });

  it("rejects dates that are too soon, too far, or fully booked", () => {
    expect(validateStep("event", { ...valid, event_date: "2026-01-02" }, { config, today }).event_date).toMatch(/3 days/);
    expect(validateStep("event", { ...valid, event_date: "2027-06-01" }, { config, today }).event_date).toMatch(/year/);
    expect(validateStep("event", valid, { config, today, available: false }).event_date).toMatch(/fully booked/);
  });
});

describe("validateStep: guests and package", () => {
  it("rejects non-integer and oversized guest counts", () => {
    expect(validateStep("guests", { ...EMPTY_PLAN, guests: "abc" }, { config }).guests).toBeDefined();
    expect(validateStep("guests", { ...EMPTY_PLAN, guests: "5000" }, { config }).guests).toMatch(/call us/);
    expect(validateStep("guests", { ...EMPTY_PLAN, guests: "120" }, { config })).toEqual({});
  });

  it("enforces the package minimum", () => {
    const form = { ...EMPTY_PLAN, guests: "30", package_id: 2 };
    expect(validateStep("package", form, { packages }).package_id).toMatch(/starts at 50/);
    expect(validateStep("package", { ...form, guests: "60" }, { packages })).toEqual({});
    expect(validateStep("package", { ...form, package_id: null }, { packages }).package_id).toBeDefined();
  });
});

describe("validateStep: details", () => {
  it("requires a name and a Kenyan phone, email optional but valid", () => {
    const base = { ...EMPTY_PLAN, name: "Wanjiru", phone: "0712 345 678" };
    expect(validateStep("details", base)).toEqual({});
    expect(validateStep("details", { ...base, phone: "12345" }).phone).toBeDefined();
    expect(validateStep("details", { ...base, email: "nope" }).email).toBeDefined();
    expect(validateStep("details", { ...base, name: "  " }).name).toBeDefined();
  });
});

describe("helpers", () => {
  it.each(["0712345678", "+254712345678", "254 712 345 678", "0112 345 678"])("accepts %s", (phone) => {
    expect(isValidKenyanPhone(phone)).toBe(true);
  });

  it("canEstimate only when package, zone, style and enough guests are set", () => {
    const form = { ...EMPTY_PLAN, package_id: 2, zone: "metro", guests: "80" };
    expect(canEstimate(form, packages)).toBe(true);
    expect(canEstimate({ ...form, guests: "10" }, packages)).toBe(false);
    expect(canEstimate({ ...form, zone: "" }, packages)).toBe(false);
  });
});
