import { describe, expect, it } from "vitest";
import { formatDate, formatKES, formatPhone, splitName } from "./format";

describe("format utils", () => {
  it("formats shillings with grouping", () => {
    expect(formatKES(280000)).toBe("KES 280,000");
    expect(formatKES(undefined)).toBe("KES 0");
  });

  it("formats Kenyan phone numbers for display", () => {
    expect(formatPhone("254712345678")).toBe("+254 712 345 678");
    expect(formatPhone("712345678")).toBe("+254 712 345 678");
  });

  it("formats ISO dates without timezone drift", () => {
    expect(formatDate("2026-11-14")).toBe("Sat, 14 Nov 2026");
    expect(formatDate("")).toBe("");
  });

  it("splits dish names for the two-line hero", () => {
    expect(splitName("Nyama Choma")).toEqual(["Nyama", "Choma"]);
    expect(splitName("Ugali & Sukuma Wiki")).toEqual(["Ugali &", "Sukuma Wiki"]);
    expect(splitName("Mukimo")).toEqual(["", "Mukimo"]);
  });
});
