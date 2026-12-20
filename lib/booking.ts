import { randomInt } from "node:crypto";
import { addTicket, getTicket, getTickets, saveTickets, type Passenger, type Ticket } from "./db";
import { getTrain, seatIds, stopIndex, type Train } from "./network";
import { basePrice, priceFor, type Cls, type PaxType } from "./pricing";
import { isValidDate, minutesUntil, nowParts } from "./time";
import { trainState } from "./traffic";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const makeRef = () => {
  for (;;) {
    let r = "RG";
    for (let i = 0; i < 6; i++) r += ALPHABET[randomInt(ALPHABET.length)];
    if (!getTicket(r)) return r;
  }
};

/** Seats already sold on any overlapping part of the requested segment. */
export function takenSeats(train: Train, date: string, fromIdx: number, toIdx: number, cls: Cls) {
  const taken = new Set<string>();
  for (const t of getTickets()) {
    if (t.status !== "confirmed" || t.trainId !== train.id || t.date !== date || t.cls !== cls) continue;
    const a = stopIndex(train, t.from);
    const b = stopIndex(train, t.to);
    if (a < toIdx && b > fromIdx) t.passengers.forEach((p) => taken.add(p.seat));
  }
  return taken;
}

type Result = { ok: true; ticket: Ticket } | { ok: false; error: string; status: number };
const fail = (error: string, status = 400): Result => ({ ok: false, error, status });

export function createTicket(input: unknown): Result {
  const b = (input ?? {}) as {
    trainId?: string; date?: string; from?: string; to?: string; cls?: string; email?: string;
    passengers?: { name?: string; type?: string; seat?: string }[];
  };
  const train = b.trainId ? getTrain(b.trainId) : undefined;
  if (!train) return fail("Unknown train.");
  const fi = stopIndex(train, b.from ?? "");
  const ti = stopIndex(train, b.to ?? "");
  if (fi < 0 || ti <= fi) return fail("This train does not run between the selected stations.");
  const date = b.date ?? "";
  const now = nowParts();
  if (!isValidDate(date) || date < now.date) return fail("Choose a valid travel date.");
  if (b.cls !== "first" && b.cls !== "second") return fail("Choose a travel class.");
  const cls = b.cls as Cls;
  const email = (b.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");

  const state = trainState(train, date, now);
  if (state.cancelled) return fail("This train is cancelled.", 409);
  if (minutesUntil(date, state.stops[fi].at, now) <= 0) return fail("This train has already left the station.", 409);

  const list = b.passengers ?? [];
  if (list.length < 1 || list.length > 6) return fail("Book between 1 and 6 passengers.");
  const valid = new Set(seatIds(train, cls));
  const taken = takenSeats(train, date, fi, ti, cls);
  const chosen = new Set<string>();
  const passengers: Passenger[] = [];
  const base = basePrice(train, fi, ti, cls);
  let total = 0;
  for (const p of list) {
    const name = (p.name ?? "").trim();
    const type = p.type as PaxType;
    const seat = p.seat ?? "";
    if (name.length < 2 || name.length > 60) return fail("Enter each passenger's full name.");
    if (!["adult", "child", "senior"].includes(type)) return fail("Invalid passenger type.");
    if (!valid.has(seat)) return fail("Invalid seat selection.");
    if (taken.has(seat) || chosen.has(seat)) return fail(`Seat ${seat} is no longer available. Pick another seat.`, 409);
    chosen.add(seat);
    passengers.push({ name, type, seat });
    total += priceFor(base, type);
  }

  const ticket: Ticket = {
    ref: makeRef(), trainId: train.id, date, from: b.from!, to: b.to!, cls, passengers, email,
    total, status: "confirmed", refund: 0, createdAt: new Date().toISOString(),
  };
  addTicket(ticket);
  return { ok: true, ticket };
}

export const CANCEL_WINDOW_MIN = 120;

export function canCancel(t: Ticket) {
  if (t.status !== "confirmed") return false;
  const train = getTrain(t.trainId);
  if (!train) return false;
  const dep = train.stops[stopIndex(train, t.from)].at;
  return minutesUntil(t.date, dep) >= CANCEL_WINDOW_MIN;
}

export function cancelTicket(ref: string, email: string): { ok: true; refund: number } | { ok: false; error: string; status: number } {
  const t = getTicket(ref);
  if (!t || t.email !== email.trim().toLowerCase()) return { ok: false, error: "No booking matches that reference and email.", status: 404 };
  if (!canCancel(t)) return { ok: false, error: "Tickets can only be cancelled up to 2 hours before departure.", status: 409 };
  t.status = "cancelled";
  t.refund = Math.round(t.total * 0.9);
  saveTickets();
  return { ok: true, refund: t.refund };
}
