import { stopIndex, trains, seatIds, type Train } from "./network";
import { basePrice, type Cls } from "./pricing";
import { minutesUntil, nowParts } from "./time";
import { takenSeats } from "./booking";
import { trainState, type TrainState } from "./traffic";

export type Trip = {
  train: Train;
  state: TrainState;
  fromIdx: number;
  toIdx: number;
  dep: number;
  arr: number;
  duration: number;
  price: Record<Cls, number>;
  free: Record<Cls, number>;
  bookable: boolean;
  reason: string;
};

export function findTrips(from: string, to: string, date: string): Trip[] {
  const now = nowParts();
  const out: Trip[] = [];
  for (const train of trains) {
    const fi = stopIndex(train, from);
    const ti = stopIndex(train, to);
    if (fi < 0 || ti <= fi) continue;
    const state = trainState(train, date, now);
    const dep = state.stops[fi].at;
    const arr = state.stops[ti].at;
    const gone = minutesUntil(date, dep, now) <= 0;
    if (gone && date === now.date) continue;
    const free = {
      first: seatIds(train, "first").length - takenSeats(train, date, fi, ti, "first").size,
      second: seatIds(train, "second").length - takenSeats(train, date, fi, ti, "second").size,
    };
    const reason = state.cancelled ? "Cancelled" : free.first + free.second === 0 ? "Sold out" : "";
    out.push({
      train, state, fromIdx: fi, toIdx: ti, dep, arr, duration: arr - dep,
      price: { first: basePrice(train, fi, ti, "first"), second: basePrice(train, fi, ti, "second") },
      free, bookable: !reason, reason,
    });
  }
  return out.sort((a, b) => a.dep - b.dep);
}
