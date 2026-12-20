"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PAX_FACTOR, PAX_LABEL, priceFor, type Cls, type PaxType } from "@/lib/pricing";

type Props = {
  trainId: string;
  from: string;
  to: string;
  date: string;
  base: Record<Cls, number>;
  seats: Record<Cls, string[]>;
  taken: Record<Cls, string[]>;
  initialPax: number;
  initialCls: Cls;
};
type P = { name: string; type: PaxType; seat: string };

export default function BookingForm({ trainId, from, to, date, base, seats, taken, initialPax, initialCls }: Props) {
  const router = useRouter();
  const [cls, setCls] = useState<Cls>(initialCls);
  const [pax, setPax] = useState<P[]>(Array.from({ length: initialPax }, () => ({ name: "", type: "adult", seat: "" })));
  const [active, setActive] = useState(0);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    const out: string[][] = [];
    for (let i = 0; i < seats[cls].length; i += 4) out.push(seats[cls].slice(i, i + 4));
    return out;
  }, [seats, cls]);
  const takenSet = useMemo(() => new Set(taken[cls]), [taken, cls]);
  // Drop seats that were sold to someone else since the page loaded.
  useEffect(() => {
    setPax((l) => (l.some((p) => takenSet.has(p.seat)) ? l.map((p) => (takenSet.has(p.seat) ? { ...p, seat: "" } : p)) : l));
  }, [takenSet]);
  const total = pax.reduce((sum, p) => sum + priceFor(base[cls], p.type), 0);
  const ready = pax.every((p) => p.name.trim().length >= 2 && p.seat) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const update = (i: number, patch: Partial<P>) => setPax((l) => l.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  function switchClass(c: Cls) {
    setCls(c);
    setPax((l) => l.map((p) => ({ ...p, seat: "" })));
    setActive(0);
  }

  function clickSeat(seat: string) {
    if (takenSet.has(seat)) return;
    const owner = pax.findIndex((p) => p.seat === seat);
    if (owner === active) return update(active, { seat: "" });
    if (owner >= 0) return setActive(owner);
    update(active, { seat });
    const nextFree = pax.findIndex((p, i) => i !== active && !p.seat);
    if (nextFree >= 0) setActive(nextFree);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trainId, from, to, date, cls, email, passengers: pax }),
      });
      const data = await r.json();
      if (!r.ok) {
        setError(data.error ?? "Booking failed.");
        if (r.status === 409) router.refresh();
        return;
      }
      router.push(`/ticket/${data.ref}`);
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <section className="panel p-4 sm:p-5">
          <h2 className="mb-3 text-lg font-bold">Travel class</h2>
          <div className="grid grid-cols-2 gap-3">
            {(["second", "first"] as Cls[]).map((c) => (
              <button type="button" key={c} onClick={() => switchClass(c)} aria-pressed={cls === c}
                className={`rounded-md border-2 p-3 text-left ${cls === c ? "border-brand bg-blue-50" : "border-line bg-white"}`}>
                <div className="font-bold">{c === "first" ? "First class" : "Second class"}</div>
                <div className="tnum text-slate-600">{base[c]} MAD per adult</div>
              </button>
            ))}
          </div>
        </section>

        <section className="panel p-4 sm:p-5">
          <h2 className="mb-3 text-lg font-bold">Passengers</h2>
          <div className="space-y-3">
            {pax.map((p, i) => (
              <div key={i} className={`grid gap-3 rounded-md border-2 p-3 sm:grid-cols-[1fr_12rem_5rem] ${active === i ? "border-brand" : "border-line"}`} onFocus={() => setActive(i)}>
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold">Passenger {i + 1} full name</span>
                  <input className="field" value={p.name} onChange={(e) => update(i, { name: e.target.value })} autoComplete="name" required />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold">Fare</span>
                  <select className="field" value={p.type} onChange={(e) => update(i, { type: e.target.value as PaxType })}>
                    {(Object.keys(PAX_FACTOR) as PaxType[]).map((k) => <option key={k} value={k}>{PAX_LABEL[k]}</option>)}
                  </select>
                </label>
                <div>
                  <span className="mb-1 block text-sm font-semibold">Seat</span>
                  <div className={`rounded-md border px-3 py-2.5 font-bold ${p.seat ? "border-ok text-ok" : "border-line text-slate-500"}`}>{p.seat || "None"}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel p-4 sm:p-5">
          <h2 className="mb-1 text-lg font-bold">Choose seats</h2>
          <p className="mb-4 text-sm text-slate-600">Selecting for passenger {active + 1}. Tap a seat to assign it.</p>
          <div className="mx-auto w-fit space-y-1.5" role="group" aria-label="Seat map">
            {rows.map((r) => (
              <div key={r[0]} className="flex items-center gap-1.5">
                <span className="tnum w-6 text-right text-xs text-slate-500">{r[0].slice(0, -1)}</span>
                {r.map((s, i) => {
                  const owner = pax.findIndex((p) => p.seat === s);
                  const isTaken = takenSet.has(s);
                  return (
                    <span key={s} className={i === 2 ? "ml-5" : ""}>
                      <button type="button" disabled={isTaken} onClick={() => clickSeat(s)} aria-label={`Seat ${s}${isTaken ? " taken" : ""}`}
                        className={`h-9 w-10 rounded-t-lg border text-xs font-bold ${
                          isTaken ? "border-slate-300 bg-slate-300 text-slate-500"
                          : owner >= 0 ? "border-brand bg-brand text-white"
                          : "border-line bg-white hover:border-brand"}`}>
                        {owner >= 0 ? `P${owner + 1}` : s.slice(-1)}
                      </button>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
        <section className="panel p-4 sm:p-5">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Email for your ticket</span>
            <input type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
          <dl className="mt-4 space-y-1 border-t border-line pt-4">
            {pax.map((p, i) => (
              <div key={i} className="flex justify-between text-sm">
                <dt>Passenger {i + 1}, {p.type}</dt>
                <dd className="tnum">{priceFor(base[cls], p.type)} MAD</dd>
              </div>
            ))}
            <div className="flex justify-between border-t border-line pt-2 text-lg font-bold">
              <dt>Total</dt>
              <dd className="tnum">{total} MAD</dd>
            </div>
          </dl>
          {error && <p role="alert" className="mt-3 rounded bg-red-50 p-3 text-sm font-semibold text-bad">{error}</p>}
          <button className="btn btn-primary mt-4 w-full" disabled={!ready || busy}>{busy ? "Booking..." : `Pay ${total} MAD`}</button>
          <p className="mt-2 text-xs text-slate-600">Demo checkout. No payment is taken.</p>
        </section>
      </aside>
    </form>
  );
}
