import Link from "next/link";
import { notFound } from "next/navigation";
import StatusBadge from "@/components/StatusBadge";
import { getTrain, stationName, trainLabel } from "@/lib/network";
import { fmt, isValidDate, nowParts, prettyDate } from "@/lib/time";
import { trainState } from "@/lib/traffic";

export const dynamic = "force-dynamic";

export default async function TrainPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ date?: string }> }) {
  const { id } = await params;
  const { date: d } = await searchParams;
  const train = getTrain(id.toUpperCase());
  if (!train) notFound();
  const now = nowParts();
  const date = d && isValidDate(d) ? d : now.date;
  const s = trainState(train, date, now);
  const passed = (at: number) => date < now.date || (date === now.date && at <= now.minutes);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold">{trainLabel(train)}</h1>
        <p className="mt-1 text-slate-700">{stationName(s.origin)} to {stationName(s.destination)}, {prettyDate(date)}</p>
        <div className="mt-3 flex items-center gap-3">
          <StatusBadge status={s.status} delay={s.delay} />
          {s.note && <span className="text-slate-700">{s.note}</span>}
        </div>
      </div>
      <ol className="panel divide-y divide-line">
        {train.stops.map((stop, i) => {
          const at = s.stops[i].at;
          const done = !s.cancelled && passed(at);
          return (
            <li key={stop.station} className="grid grid-cols-[1fr_auto] items-center gap-3 p-4">
              <div className="flex items-center gap-3">
                <span className={`h-3 w-3 rounded-full border-2 ${done ? "border-ok bg-ok" : "border-ink bg-white"}`} aria-hidden />
                <span className={`font-semibold ${done ? "text-slate-500" : ""}`}>{stationName(stop.station)}</span>
              </div>
              <div className="tnum text-right">
                <span className="font-bold">{fmt(at)}</span>
                {s.delay > 0 && <span className="ml-2 text-sm text-slate-500 line-through">{fmt(stop.at)}</span>}
              </div>
            </li>
          );
        })}
      </ol>
      <Link href="/traffic" className="btn btn-ghost">Back to live traffic</Link>
    </div>
  );
}
