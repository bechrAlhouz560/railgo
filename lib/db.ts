import fs from "node:fs";
import path from "node:path";
import type { Cls, PaxType } from "./pricing";

export type Passenger = { name: string; type: PaxType; seat: string };
export type Ticket = {
  ref: string;
  trainId: string;
  date: string;
  from: string;
  to: string;
  cls: Cls;
  passengers: Passenger[];
  email: string;
  total: number;
  status: "confirmed" | "cancelled";
  refund: number;
  createdAt: string;
};
export type Disruption = { trainId: string; date: string; delay: number; cancelled: boolean; note: string };
type DB = { tickets: Ticket[]; disruptions: Disruption[] };

// JSON file storage keeps the demo dependency free. Swap this module for Prisma/Postgres in production.
const FILE = path.join(process.cwd(), ".data", "db.json");
const g = globalThis as unknown as { __railgo?: DB };

function load(): DB {
  if (g.__railgo) return g.__railgo;
  try {
    g.__railgo = JSON.parse(fs.readFileSync(FILE, "utf8")) as DB;
  } catch {
    g.__railgo = { tickets: [], disruptions: [] };
  }
  return g.__railgo;
}

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(load()));
  fs.renameSync(FILE + ".tmp", FILE);
}

export const getTickets = () => load().tickets;
export const getTicket = (ref: string) => load().tickets.find((t) => t.ref === ref);
export function addTicket(t: Ticket) {
  load().tickets.push(t);
  save();
}
export function saveTickets() {
  save();
}

export const getDisruption = (trainId: string, date: string) =>
  load().disruptions.find((d) => d.trainId === trainId && d.date === date);

export function setDisruption(d: Disruption) {
  const db = load();
  db.disruptions = db.disruptions.filter((x) => !(x.trainId === d.trainId && x.date === d.date));
  db.disruptions.push(d);
  save();
}

export function clearDisruption(trainId: string, date: string) {
  const db = load();
  db.disruptions = db.disruptions.filter((x) => !(x.trainId === trainId && x.date === date));
  save();
}
