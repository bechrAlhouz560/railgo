import type { Train } from "./network";

export type Cls = "first" | "second";
export type PaxType = "adult" | "child" | "senior";

export const PAX_FACTOR: Record<PaxType, number> = { adult: 1, child: 0.5, senior: 0.7 };
export const PAX_LABEL: Record<PaxType, string> = {
  adult: "Adult",
  child: "Child (50% off)",
  senior: "Senior 60+ (30% off)",
};

const RATE = {
  express: { second: 0.55, first: 0.9 },
  regional: { second: 0.32, first: 0.5 },
};

/** Adult fare in MAD for a segment, rounded to 5 MAD with a 15 MAD minimum. */
export function basePrice(t: Train, fromIdx: number, toIdx: number, cls: Cls) {
  const km = Math.abs(t.stops[toIdx].km - t.stops[fromIdx].km);
  return Math.max(15, Math.round((km * RATE[t.type][cls]) / 5) * 5);
}

export const priceFor = (base: number, pax: PaxType) => Math.round(base * PAX_FACTOR[pax]);
