import Link from "next/link";
import SearchForm from "@/components/SearchForm";
import { stationName } from "@/lib/network";
import { snapshot } from "@/lib/traffic";
import { addDays, fmt, nowParts } from "@/lib/time";

export const dynamic = "force-dynamic";

const popular = [["tng", "cas"], ["rba", "fez"], ["cas", "mrk"], ["fez", "ouj"]];

export default function Home() {
  const now = nowParts();
  const snap = snapshot();
  const running = snap.trains.filter((t) => t.status === "running").length;
  const late = snap.trains.filter((t) => t.delay >= 5 && !t.cancelled && t.status !== "arrived").length;

  return (
    <div className="space-y-10">
      <section>
        <h1 className="mb-2 max-w-2xl text-4xl font-extrabold leading-tight">Where are you going?</h1>
        <p className="mb-6 max-w-xl text-lg text-slate-700">Search trains, pick your seat, and get a ticket with a QR code in under two minutes.</p>
        <SearchForm today={now.date} maxDate={addDays(now.date, 60)} defaults={{ from: "tng", to: "cas", date: now.date, pax: 1 }} />
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="panel p-5">
          <h2 className="mb-3 text-lg font-bold">Popular journeys</h2>
          <ul className="divide-y divide-line">
            {popular.map(([a, b]) => (
              <li key={a + b}>
                <Link href={`/search?from=${a}&to=${b}&date=${now.date}&pax=1`} className="flex justify-between py-3 font-semibold hover:text-brand">
                  <span>{stationName(a)} to {stationName(b)}</span>
                  <span className="text-slate-500">Today</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg bg-board p-5 text-white">
          <h2 className="mb-3 text-lg font-bold">Network right now</h2>
          <div className="grid grid-cols-3 gap-3 font-mono">
            <div><div className="tnum text-4xl font-bold text-amber">{fmt(snap.minutes)}</div><div className="font-sans text-sm text-white/70">Local time</div></div>
            <div><div className="tnum text-4xl font-bold text-amber">{running}</div><div className="font-sans text-sm text-white/70">Trains running</div></div>
            <div><div className="tnum text-4xl font-bold text-amber">{late}</div><div className="font-sans text-sm text-white/70">Delayed</div></div>
          </div>
          <Link href="/traffic" className="btn mt-5 w-full bg-white text-ink hover:bg-slate-200">Open live traffic board</Link>
        </div>
      </section>
    </div>
  );
}
