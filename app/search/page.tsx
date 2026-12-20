import Link from "next/link";
import SearchForm from "@/components/SearchForm";
import StatusBadge from "@/components/StatusBadge";
import { stationById, stationName } from "@/lib/network";
import { findTrips } from "@/lib/search";
import { addDays, duration, fmt, isValidDate, nowParts, prettyDate } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "Search results" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const now = nowParts();
  const maxDate = addDays(now.date, 60);
  const from = sp.from ?? "";
  const to = sp.to ?? "";
  const date = sp.date && isValidDate(sp.date) ? sp.date : now.date;
  const pax = Math.min(6, Math.max(1, Number(sp.pax) || 1));
  const form = <SearchForm today={now.date} maxDate={maxDate} defaults={{ from: stationById(from) ? from : "tng", to: stationById(to) ? to : "cas", date, pax }} />;

  let problem = "";
  if (!stationById(from) || !stationById(to)) problem = "Choose both stations.";
  else if (from === to) problem = "Choose two different stations.";
  else if (date < now.date) problem = "That date has passed. Pick today or later.";
  else if (date > maxDate) problem = "Tickets go on sale 60 days ahead.";

  const trips = problem ? [] : findTrips(from, to, date);
  const q = (d: string) => `/search?from=${from}&to=${to}&date=${d}&pax=${pax}`;

  return (
    <div className="space-y-6">
      {form}
      {problem ? (
        <p role="alert" className="panel p-5 font-semibold text-bad">{problem}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-extrabold">{stationName(from)} to {stationName(to)}</h1>
            <div className="flex items-center gap-2">
              {date > now.date && <Link href={q(addDays(date, -1))} className="btn btn-ghost">Previous day</Link>}
              <span className="px-2 font-semibold">{prettyDate(date)}</span>
              {date < maxDate && <Link href={q(addDays(date, 1))} className="btn btn-ghost">Next day</Link>}
            </div>
          </div>
          {trips.length === 0 ? (
            <div className="panel p-6">
              <p className="font-semibold">No direct trains left on this day.</p>
              <p className="mt-1 text-slate-700">Try another date. The Atlantic and Eastern lines meet at Rabat Ville and Kenitra, so for a trip across lines book two legs and change there.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {trips.map((t) => (
                <li key={t.train.id} className="panel grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className="tnum text-2xl font-bold">{fmt(t.dep)}</span>
                      <span className="text-slate-500">{duration(t.duration)}</span>
                      <span className="tnum text-2xl font-bold">{fmt(t.arr)}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                      <Link href={`/train/${t.train.id}?date=${date}`} className="font-semibold text-brand hover:underline">
                        {t.train.type === "express" ? "Express" : "Regional"} {t.train.id}
                      </Link>
                      <span>{t.toIdx - t.fromIdx === 1 ? "Non-stop" : `${t.toIdx - t.fromIdx - 1} ${t.toIdx - t.fromIdx === 2 ? "stop" : "stops"} on the way`}</span>
                      <StatusBadge status={t.state.status} delay={t.state.delay} />
                    </div>
                  </div>
                  {t.bookable ? (
                    <div className="grid grid-cols-2 gap-2 sm:w-80">
                      {(["second", "first"] as const).map((c) => (
                        <Link key={c} href={`/book?train=${t.train.id}&from=${from}&to=${to}&date=${date}&pax=${pax}&cls=${c}`}
                          className={`rounded-md border-2 p-3 hover:border-brand ${t.free[c] < pax ? "pointer-events-none opacity-40" : "border-line"}`}>
                          <div className="text-sm text-slate-600">{c === "first" ? "First" : "Second"} class</div>
                          <div className="tnum text-xl font-bold">{t.price[c]} MAD</div>
                          <div className="text-xs text-slate-600">{t.free[c] < pax ? "Not enough seats" : `${t.free[c]} seats left`}</div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <span className="font-bold text-bad">{t.reason}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
