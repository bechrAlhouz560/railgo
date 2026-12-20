import { redirect } from "next/navigation";
import StatusBadge from "@/components/StatusBadge";
import { getTickets } from "@/lib/db";
import { stationName, trains } from "@/lib/network";
import { fmt, isValidDate, nowParts, prettyDate } from "@/lib/time";
import { trainState } from "@/lib/traffic";
import { isAdmin } from "@/lib/auth";
import { applyDisruption, clearOne, logout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Operations" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const now = nowParts();
  const { date: d } = await searchParams;
  const date = d && isValidDate(d) ? d : now.date;

  const states = trains.map((t) => trainState(t, date, now)).sort((a, b) => a.depart - b.depart);
  const all = getTickets();
  const confirmed = all.filter((t) => t.status === "confirmed");
  const revenue = confirmed.reduce((s, t) => s + t.total, 0);
  const onDate = confirmed.filter((t) => t.date === date);
  const recent = [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Operations</h1>
        <div className="flex items-center gap-3">
          <form className="flex items-center gap-2">
            <input type="date" name="date" defaultValue={date} className="field w-auto" aria-label="Service date" />
            <button className="btn btn-ghost">Go</button>
          </form>
          <form action={logout}><button className="btn btn-ghost">Sign out</button></form>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Bookings" value={confirmed.length} />
        <Kpi label="Revenue (MAD)" value={revenue} />
        <Kpi label={`Passengers on ${prettyDate(date)}`} value={onDate.reduce((s, t) => s + t.passengers.length, 0)} />
        <Kpi label="Disrupted trains" value={states.filter((s) => s.cancelled || s.delay >= 5).length} />
      </div>

      <section>
        <h2 className="mb-3 text-xl font-bold">Trains on {prettyDate(date)}</h2>
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead className="border-b border-line text-sm text-slate-600">
              <tr><th className="p-3">Train</th><th className="p-3">Route</th><th className="p-3">Departs</th><th className="p-3">Status</th><th className="p-3">Disruption</th></tr>
            </thead>
            <tbody>
              {states.map((s) => (
                <tr key={s.id} className="border-b border-line align-top last:border-0">
                  <td className="p-3 font-semibold">{s.id}</td>
                  <td className="p-3">{stationName(s.origin)} to {stationName(s.destination)}</td>
                  <td className="tnum p-3">{fmt(s.depart - (s.delay))}</td>
                  <td className="p-3"><StatusBadge status={s.status} delay={s.delay} /></td>
                  <td className="p-3">
                    <form action={applyDisruption} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="trainId" value={s.id} />
                      <input type="hidden" name="date" value={date} />
                      <input type="number" name="delay" min={0} max={240} placeholder="Delay min" className="field w-28" aria-label={`Delay for ${s.id}`} />
                      <input name="note" placeholder="Passenger note" className="field w-44" aria-label={`Note for ${s.id}`} maxLength={120} />
                      <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="cancelled" /> Cancel</label>
                      <button className="btn btn-primary py-2">Apply</button>
                    </form>
                    {(s.cancelled || s.note) && (
                      <form action={clearOne} className="mt-1">
                        <input type="hidden" name="trainId" value={s.id} />
                        <input type="hidden" name="date" value={date} />
                        <button className="text-sm font-semibold text-brand underline">Clear disruption</button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-slate-600">Delays shown on the live board add to a small simulated background delay on the current day.</p>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Recent bookings</h2>
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="border-b border-line text-sm text-slate-600">
              <tr><th className="p-3">Ref</th><th className="p-3">Journey</th><th className="p-3">Date</th><th className="p-3">Pax</th><th className="p-3">Total</th><th className="p-3">Status</th></tr>
            </thead>
            <tbody>
              {recent.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-slate-600">No bookings yet.</td></tr>}
              {recent.map((t) => (
                <tr key={t.ref} className="border-b border-line last:border-0">
                  <td className="p-3 font-mono font-bold">{t.ref}</td>
                  <td className="p-3">{stationName(t.from)} to {stationName(t.to)}</td>
                  <td className="p-3">{t.date}</td>
                  <td className="p-3">{t.passengers.length}</td>
                  <td className="tnum p-3">{t.total} MAD</td>
                  <td className="p-3">{t.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="panel p-4">
      <div className="tnum text-3xl font-bold">{value}</div>
      <div className="text-sm text-slate-600">{label}</div>
    </div>
  );
}
