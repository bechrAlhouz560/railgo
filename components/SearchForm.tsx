"use client";

import { useState } from "react";
import { stations } from "@/lib/network";

type Props = { today: string; maxDate: string; defaults: { from: string; to: string; date: string; pax: number } };

export default function SearchForm({ today, maxDate, defaults }: Props) {
  const [from, setFrom] = useState(defaults.from);
  const [to, setTo] = useState(defaults.to);
  const same = from === to;

  return (
    <form action="/search" className="panel grid gap-3 p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-end sm:p-5">
      <label className="block">
        <span className="mb-1 block text-sm font-semibold">From</span>
        <select name="from" value={from} onChange={(e) => setFrom(e.target.value)} className="field">
          {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => { setFrom(to); setTo(from); }} className="btn btn-ghost" aria-label="Swap stations">
        Swap
      </button>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold">To</span>
        <select name="to" value={to} onChange={(e) => setTo(e.target.value)} className="field">
          {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="block sm:col-span-1">
        <span className="mb-1 block text-sm font-semibold">Date</span>
        <input type="date" name="date" min={today} max={maxDate} defaultValue={defaults.date} required className="field" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold">Passengers</span>
        <select name="pax" defaultValue={defaults.pax} className="field">
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <button className="btn btn-primary" disabled={same}>Find trains</button>
      {same && <p className="text-sm text-bad sm:col-span-3">Choose two different stations.</p>}
    </form>
  );
}
