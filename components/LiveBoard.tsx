"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lines, stations, stationName } from "@/lib/network";
import { fmt } from "@/lib/time";
import type { Snapshot, TrainState } from "@/lib/traffic";
import LineDiagram from "./LineDiagram";
import StatusBadge from "./StatusBadge";

type Filter = "active" | "delayed" | "upcoming" | "all";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "active", label: "Running" },
  { id: "delayed", label: "Delayed" },
  { id: "upcoming", label: "Upcoming" },
  { id: "all", label: "All" },
];

const isDelayed = (t: TrainState) => t.delay >= 5 && !t.cancelled && t.status !== "arrived";

export default function LiveBoard({ initial }: { initial: Snapshot }) {
  const [snap, setSnap] = useState(initial);
  const [lineId, setLineId] = useState("A");
  const [filter, setFilter] = useState<Filter>("active");
  const [station, setStation] = useState("rba");

  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const r = await fetch("/api/traffic", { cache: "no-store" });
        if (r.ok) setSnap(await r.json());
      } catch {
        /* keep the last snapshot */
      }
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const T = snap.trains;
  const running = T.filter((t) => t.status === "running");
  const delayed = T.filter(isDelayed);
  const cancelled = T.filter((t) => t.cancelled);

  const shown = T.filter((t) => {
    if (filter === "active") return t.status === "running" || t.status === "boarding";
    if (filter === "delayed") return isDelayed(t);
    if (filter === "upcoming") return t.status === "scheduled";
    return true;
  });

  const departures = T.flatMap((t) => {
    const i = t.stops.findIndex((s) => s.station === station);
    if (i < 0 || i === t.stops.length - 1 || t.status === "arrived") return [];
    return [{ t, at: t.stops[i].at }];
  })
    .filter((d) => d.at >= snap.minutes - 2 || d.t.cancelled)
    .sort((a, b) => a.at - b.at)
    .slice(0, 8);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Trains running" value={running.length} />
        <Stat label="Delayed 5+ min" value={delayed.length} tone="late" />
        <Stat label="Cancelled today" value={cancelled.length} tone="bad" />
        <Stat label="Network time" value={fmt(snap.minutes)} />
      </div>

      <section className="rounded-lg bg-board p-4 text-white sm:p-6" aria-label="Station departures">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Departures from</h2>
          <select
            value={station}
            onChange={(e) => setStation(e.target.value)}
            className="rounded border border-white/30 bg-board px-3 py-2 font-semibold text-white"
            aria-label="Station"
          >
            {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        {departures.length === 0 ? (
          <p className="py-6 text-white/70">No more departures from this station today.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {departures.map(({ t, at }) => (
              <li key={t.id} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 py-3 font-mono">
                <span className="tnum text-2xl font-bold text-amber">{fmt(at)}</span>
                <Link href={`/train/${t.id}`} className="min-w-0 truncate font-sans text-lg hover:underline">
                  {stationName(t.destination)} <span className="text-white/60">{t.id}</span>
                </Link>
                <span className="font-sans text-sm font-semibold text-amber">
                  {t.cancelled ? "Cancelled" : t.delay >= 5 ? `+${t.delay} min` : t.status === "boarding" ? "Boarding" : t.status === "running" ? "Departed" : "On time"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel p-4 sm:p-6">
        <div className="mb-2 flex flex-wrap gap-2" role="tablist">
          {lines.map((l) => (
            <button
              key={l.id}
              role="tab"
              aria-selected={lineId === l.id}
              onClick={() => setLineId(l.id)}
              className={`btn ${lineId === l.id ? "btn-primary" : "btn-ghost"}`}
            >
              {l.name}
            </button>
          ))}
        </div>
        <p className="mb-2 text-sm text-slate-600">Arrows above the line head away from the first station, arrows below head back. Amber means 5 minutes late or more.</p>
        <LineDiagram lineId={lineId} trains={T} />
      </section>

      <section>
        <div className="mb-3 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id} className={`btn ${filter === f.id ? "btn-primary" : "btn-ghost"}`}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="border-b border-line text-sm text-slate-600">
              <tr>
                <th className="p-3">Train</th><th className="p-3">Route</th>
                <th className="p-3">Departs</th><th className="p-3">Arrives</th><th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={5} className="p-6 text-center text-slate-600">No trains match this filter.</td></tr>
              )}
              {shown.map((t) => (
                <tr key={t.id} className="border-b border-line last:border-0">
                  <td className="p-3 font-semibold"><Link href={`/train/${t.id}`} className="text-brand hover:underline">{t.id}</Link></td>
                  <td className="p-3">{stationName(t.origin)} to {stationName(t.destination)}</td>
                  <td className="tnum p-3">{fmt(t.depart)}</td>
                  <td className="tnum p-3">{fmt(t.arrive)}</td>
                  <td className="p-3">
                    <StatusBadge status={t.status} delay={t.delay} />
                    {t.next && <span className="ml-2 text-sm text-slate-600">next {stationName(t.next.station)} {fmt(t.next.eta)}</span>}
                    {t.note && <div className="text-sm text-slate-600">{t.note}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number | string; tone?: "late" | "bad" }) {
  const color = tone === "late" ? "text-late" : tone === "bad" ? "text-bad" : "text-ink";
  return (
    <div className="panel p-4">
      <div className={`tnum text-3xl font-bold ${color}`}>{value}</div>
      <div className="text-sm text-slate-600">{label}</div>
    </div>
  );
}
