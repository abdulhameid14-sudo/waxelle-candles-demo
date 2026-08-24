import { describe, expect, it } from "vitest";
import { estimatedShipDate } from "../src/shared/dates.js";

// The spec's own concrete example: pour days Tuesday/Thursday, cutoff is
// Wednesday 18:00 Cairo — before it ships Thursday, after it skips to the
// following Tuesday.
describe("estimatedShipDate (pour-day math)", () => {
  it("ships Thursday when placed before Wednesday 18:00 Cairo", () => {
    // 2026-08-19 is a Wednesday. 15:00 Cairo (UTC+2/3 depending on DST rules
    // that year) — construct via a UTC instant known to land before 18:00 Cairo.
    const wednesdayAfternoonUtc = new Date("2026-08-19T12:00:00Z"); // ~14:00-15:00 Cairo
    const result = estimatedShipDate(["tuesday", "thursday"], wednesdayAfternoonUtc);
    expect(result.dateKey).toBe("2026-08-20"); // the Thursday of that week
  });

  it("skips to the following Tuesday when placed after Wednesday 18:00 Cairo", () => {
    const wednesdayNightUtc = new Date("2026-08-19T20:00:00Z"); // ~22:00-23:00 Cairo, well past 18:00
    const result = estimatedShipDate(["tuesday", "thursday"], wednesdayNightUtc);
    expect(result.dateKey).toBe("2026-08-25"); // the following Tuesday, skipping that week's Thursday
  });

  it("ships the same-week pour day when placed with days of buffer to spare", () => {
    const sundayUtc = new Date("2026-08-16T10:00:00Z");
    const result = estimatedShipDate(["tuesday", "thursday"], sundayUtc);
    expect(result.dateKey).toBe("2026-08-18"); // that week's Tuesday
  });
});
