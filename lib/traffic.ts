import { getTrain, trains, type Train, type TrainType } from "./network";
import { getDisruption } from "./db";
import { nowParts } from "./time";

export type Status = "scheduled" | "boarding" | "running" | "arrived" | "cancelled";

export type TrainState = {
  id: string;
  type: TrainType;
  lineId: string;
  dir: 1 | -1;
  origin: string;
  destination: string;
  depart: number;
  arrive: number;
  delay: number;
  cancelled: boolean;
  note: string;
  status: Status;
  km: number | null;
  next: { station: string; eta: number } | null;
  /** Stop times with the current delay applied, in minutes since midnight. */
  stops: { station: string; at: number }[];
};

export type Snapshot = { date: string; minutes: number; trains: TrainState[] };

function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Small deterministic background delay so the live board looks realistic. */
function naturalDelay(id: string, date: string) {
  const v = hash(id + date) % 100;
  if (v < 62) return 0;
  if (v < 86) return (v % 5) + 2;
  return (v % 12) + 6;
}

export function trainState(train: Train, date: string, now = nowParts()): TrainState {
  const d = getDisruption(train.id, date);
  const today = date === now.date;
  const delay = (d?.delay ?? 0) + (today ? naturalDelay(train.id, date) : 0);
  const cancelled = !!d?.cancelled;
  const stops = train.stops.map((s) => ({ station: s.station, at: s.at + delay }));
  const dep = stops[0].at;
  const arr = stops[stops.length - 1].at;

  let status: Status = "scheduled";
  let km: number | null = null;
  let next: TrainState["next"] = null;

  if (cancelled) status = "cancelled";
  else if (date < now.date) status = "arrived";
  else if (today) {
    const n = now.minutes;
    if (n > arr) status = "arrived";
    else if (n >= dep) {
      status = "running";
      for (let i = 0; i < stops.length - 1; i++) {
        if (n >= stops[i].at && n < stops[i + 1].at + 0.0001) {
          const f = (n - stops[i].at) / Math.max(1, stops[i + 1].at - stops[i].at);
          km = train.stops[i].km + f * (train.stops[i + 1].km - train.stops[i].km);
          next = { station: stops[i + 1].station, eta: stops[i + 1].at };
          break;
        }
      }
    } else if (n >= dep - 15) {
      status = "boarding";
      km = train.stops[0].km;
    }
  }

  return {
    id: train.id,
    type: train.type,
    lineId: train.lineId,
    dir: train.dir,
    origin: train.stops[0].station,
    destination: train.stops[train.stops.length - 1].station,
    depart: dep,
    arrive: arr,
    delay,
    cancelled,
    note: d?.note ?? "",
    status,
    km,
    next,
    stops,
  };
}

export function snapshot(): Snapshot {
  const now = nowParts();
  return {
    date: now.date,
    minutes: now.minutes,
    trains: trains.map((t) => trainState(t, now.date, now)).sort((a, b) => a.depart - b.depart),
  };
}

export function stateFor(id: string, date: string) {
  const t = getTrain(id);
  return t ? trainState(t, date) : null;
}
