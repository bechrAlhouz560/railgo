import Link from "next/link";
import BookingForm from "@/components/BookingForm";
import { takenSeats } from "@/lib/booking";
import { getTrain, seatIds, stationName, stopIndex, trainLabel } from "@/lib/network";
import { basePrice } from "@/lib/pricing";
import { fmt, isValidDate, minutesUntil, nowParts, prettyDate } from "@/lib/time";
import { trainState } from "@/lib/traffic";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book tickets" };

export default async function BookPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const train = getTrain(sp.train ?? "");
  const from = sp.from ?? "";
  const to = sp.to ?? "";
  const date = sp.date ?? "";
  const fi = train ? stopIndex(train, from) : -1;
  const ti = train ? stopIndex(train, to) : -1;
  const now = nowParts();

  const bad = (msg: string) => (
    <div className="panel p-6">
      <p className="font-semibold">{msg}</p>
      <Link href="/" className="btn btn-primary mt-4">Search again</Link>
    </div>
  );

  if (!train || fi < 0 || ti <= fi || !isValidDate(date) || date < now.date) return bad("We could not find that journey.");
  const state = trainState(train, date, now);
  if (state.cancelled) return bad("This train is cancelled. Pick another departure.");
  if (minutesUntil(date, state.stops[fi].at, now) <= 0) return bad("This train has already left. Pick a later departure.");

  const pax = Math.min(6, Math.max(1, Number(sp.pax) || 1));
  const cls = sp.cls === "first" ? "first" : "second";
  const taken = {
    first: [...takenSeats(train, date, fi, ti, "first")],
    second: [...takenSeats(train, date, fi, ti, "second")],
  };

  return (
    <div className="space-y-6">
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h1 className="text-2xl font-extrabold">{stationName(from)} to {stationName(to)}</h1>
          <p className="text-slate-700">{prettyDate(date)} on {trainLabel(train)}</p>
        </div>
        <div className="tnum text-2xl font-bold">{fmt(state.stops[fi].at)} <span className="font-normal text-slate-500">to</span> {fmt(state.stops[ti].at)}</div>
      </div>
      <BookingForm
        trainId={train.id} from={from} to={to} date={date}
        base={{ first: basePrice(train, fi, ti, "first"), second: basePrice(train, fi, ti, "second") }}
        seats={{ first: seatIds(train, "first"), second: seatIds(train, "second") }}
        taken={taken} initialPax={pax} initialCls={cls}
      />
    </div>
  );
}
