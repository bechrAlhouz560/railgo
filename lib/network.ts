export type Station = { id: string; name: string; city: string };
export type LineStop = { station: string; km: number; major: boolean };
export type Line = { id: string; name: string; stops: LineStop[] };
export type TrainType = "express" | "regional";
export type Stop = { station: string; km: number; at: number };
export type Train = {
  id: string;
  type: TrainType;
  lineId: string;
  dir: 1 | -1;
  stops: Stop[];
  seats: { first: number; second: number };
};

export const stations: Station[] = [
  { id: "tng", name: "Tangier Ville", city: "Tangier" },
  { id: "asl", name: "Asilah", city: "Asilah" },
  { id: "knz", name: "Kenitra", city: "Kenitra" },
  { id: "rba", name: "Rabat Ville", city: "Rabat" },
  { id: "cas", name: "Casa Voyageurs", city: "Casablanca" },
  { id: "stt", name: "Settat", city: "Settat" },
  { id: "bgr", name: "Benguerir", city: "Benguerir" },
  { id: "mrk", name: "Marrakech", city: "Marrakech" },
  { id: "skc", name: "Sidi Kacem", city: "Sidi Kacem" },
  { id: "mkn", name: "Meknes", city: "Meknes" },
  { id: "fez", name: "Fes", city: "Fes" },
  { id: "taz", name: "Taza", city: "Taza" },
  { id: "gcf", name: "Guercif", city: "Guercif" },
  { id: "ouj", name: "Oujda", city: "Oujda" },
];

export const lines: Line[] = [
  {
    id: "A",
    name: "Atlantic line",
    stops: [
      { station: "tng", km: 0, major: true },
      { station: "asl", km: 47, major: false },
      { station: "knz", km: 221, major: true },
      { station: "rba", km: 271, major: true },
      { station: "cas", km: 351, major: true },
      { station: "stt", km: 415, major: false },
      { station: "bgr", km: 510, major: false },
      { station: "mrk", km: 581, major: true },
    ],
  },
  {
    id: "B",
    name: "Eastern line",
    stops: [
      { station: "rba", km: 0, major: true },
      { station: "knz", km: 50, major: true },
      { station: "skc", km: 120, major: false },
      { station: "mkn", km: 185, major: true },
      { station: "fez", km: 250, major: true },
      { station: "taz", km: 380, major: true },
      { station: "gcf", km: 450, major: false },
      { station: "ouj", km: 570, major: true },
    ],
  },
];

const byId = new Map(stations.map((s) => [s.id, s]));
export const stationById = (id: string) => byId.get(id);
export const stationName = (id: string) => byId.get(id)?.name ?? id;

const SPEED: Record<TrainType, number> = { express: 135, regional: 75 };
const DWELL: Record<TrainType, number> = { express: 3, regional: 2 };
const SEATS = { express: { first: 24, second: 96 }, regional: { first: 16, second: 80 } };

function build(line: Line, type: TrainType, dir: 1 | -1, depart: number, id: string): Train | null {
  const ordered = dir === 1 ? line.stops : [...line.stops].reverse();
  const picked = ordered.filter((s, i) => type === "regional" || s.major || i === 0 || i === ordered.length - 1);
  let t = depart;
  const stops: Stop[] = picked.map((s, i) => {
    if (i > 0) t += (Math.abs(s.km - picked[i - 1].km) / SPEED[type]) * 60 + DWELL[type];
    return { station: s.station, km: s.km, at: Math.round(t) };
  });
  if (stops[stops.length - 1].at > 1435) return null;
  return { id, type, lineId: line.id, dir, stops, seats: SEATS[type] };
}

const h = (n: number) => n * 60;
const plan: { line: string; type: TrainType; dir: 1 | -1; deps: number[] }[] = [
  { line: "A", type: "express", dir: 1, deps: [h(6), h(8), h(10), h(12), h(14), h(16), h(18)] },
  { line: "A", type: "express", dir: -1, deps: [h(7), h(9), h(11), h(13), h(15), h(17), h(19)] },
  { line: "A", type: "regional", dir: 1, deps: [h(7.5), h(11.5), h(15.5)] },
  { line: "A", type: "regional", dir: -1, deps: [h(8), h(12), h(16)] },
  { line: "B", type: "express", dir: 1, deps: [h(7), h(11), h(15)] },
  { line: "B", type: "express", dir: -1, deps: [h(8), h(12), h(16)] },
  { line: "B", type: "regional", dir: 1, deps: [h(9), h(13)] },
  { line: "B", type: "regional", dir: -1, deps: [h(10), h(14)] },
];

function generate(): Train[] {
  const out: Train[] = [];
  let ex = 100;
  let rg = 200;
  for (const p of plan) {
    const line = lines.find((l) => l.id === p.line)!;
    for (const dep of p.deps) {
      const id = p.type === "express" ? `EX${++ex}` : `RG${++rg}`;
      const t = build(line, p.type, p.dir, dep, id);
      if (t) out.push(t);
    }
  }
  return out;
}

export const trains: Train[] = generate();
const trainMap = new Map(trains.map((t) => [t.id, t]));
export const getTrain = (id: string) => trainMap.get(id);
export const stopIndex = (t: Train, station: string) => t.stops.findIndex((s) => s.station === station);
export const trainLabel = (t: Train) =>
  `${t.type === "express" ? "Express" : "Regional"} ${t.id}`;

export function seatIds(t: Train, cls: "first" | "second"): string[] {
  const firstRows = t.seats.first / 4;
  const start = cls === "first" ? 1 : firstRows + 1;
  const count = t.seats[cls];
  return Array.from({ length: count }, (_, i) => `${start + Math.floor(i / 4)}${"ABCD"[i % 4]}`);
}
