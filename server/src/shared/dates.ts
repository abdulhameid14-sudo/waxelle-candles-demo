const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

interface CairoParts {
  weekday: string;
  hour: number;
  minute: number;
  dateKey: string;
  label: string;
}

function cairoParts(date: Date): CairoParts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Cairo",
    weekday: "long",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const labelFmt = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", month: "short", day: "numeric" });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value])) as Record<string, string>;
  const hour = parts.hour === "24" ? 0 : Number.parseInt(parts.hour ?? "0", 10);
  return {
    weekday: (parts.weekday ?? "").toLowerCase(),
    hour,
    minute: Number.parseInt(parts.minute ?? "0", 10),
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
    label: labelFmt.format(date),
  };
}

/**
 * Pour-day ship-date math.
 *
 * Each pour day's order cutoff is 18:00 Cairo time the day before it. The
 * spec's one concrete example — "orders placed after Wednesday 18:00 ship
 * the following pour day," with pour days Tuesday/Thursday — is exactly
 * this rule applied to Thursday's cutoff. Generalized here to any pour-day
 * set in settings.
 */
export function estimatedShipDate(pourDays: string[], placedAt = new Date()): { date: Date; dateKey: string; label: string } {
  const days = pourDays.map((d) => d.toLowerCase());
  const now = cairoParts(placedAt);
  const nowMinutes = now.hour * 60 + now.minute;

  for (let offset = 0; offset < 14; offset++) {
    const candidate = new Date(placedAt.getTime() + offset * 24 * 60 * 60 * 1000);
    const candidateParts = cairoParts(candidate);
    if (!days.includes(candidateParts.weekday)) continue;

    const cutoffOffsetDays = offset - 1;
    if (cutoffOffsetDays < 0) continue; // pour day is today; its cutoff already passed
    if (cutoffOffsetDays === 0 && nowMinutes >= 18 * 60) continue; // past today's 18:00 cutoff

    return { date: candidate, dateKey: candidateParts.dateKey, label: candidateParts.label };
  }

  // Unreachable in practice — pour days recur at least weekly.
  const fallback = new Date(placedAt.getTime() + 14 * 24 * 60 * 60 * 1000);
  const fallbackParts = cairoParts(fallback);
  return { date: fallback, dateKey: fallbackParts.dateKey, label: fallbackParts.label };
}

export type DeliveryZone = "cairo" | "delta" | "upper_egypt";

const CAIRO_GOVERNORATES = new Set(["cairo", "giza", "qalyubia"]);
const DELTA_GOVERNORATES = new Set([
  "alexandria",
  "dakahlia",
  "sharqia",
  "gharbia",
  "monufia",
  "beheira",
  "kafr el sheikh",
  "damietta",
  "ismailia",
  "port said",
  "suez",
]);

export function deliveryZone(governorate: string): DeliveryZone {
  const key = governorate.trim().toLowerCase();
  if (CAIRO_GOVERNORATES.has(key)) return "cairo";
  if (DELTA_GOVERNORATES.has(key)) return "delta";
  return "upper_egypt";
}

export function deliveryDaysForZone(
  zone: DeliveryZone,
  settings: { deliveryCairoDays: number; deliveryDeltaDays: number; deliveryUpperEgyptDays: number },
): number {
  if (zone === "cairo") return settings.deliveryCairoDays;
  if (zone === "delta") return settings.deliveryDeltaDays;
  return settings.deliveryUpperEgyptDays;
}

export function formatDeliveryWindow(shipDate: Date, deliveryDays: number): string {
  const start = cairoParts(shipDate).label;
  const end = cairoParts(new Date(shipDate.getTime() + deliveryDays * 24 * 60 * 60 * 1000)).label;
  return `${start} – ${end}`;
}
