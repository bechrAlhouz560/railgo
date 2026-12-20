import { notFound } from "next/navigation";
import QRCode from "qrcode";
import CancelButton from "@/components/CancelButton";
import PrintButton from "@/components/PrintButton";
import { canCancel } from "@/lib/booking";
import { getTicket } from "@/lib/db";
import { getTrain, stationName, stopIndex, trainLabel } from "@/lib/network";
import { PAX_LABEL } from "@/lib/pricing";
import { fmt, prettyDate } from "@/lib/time";
import { trainState } from "@/lib/traffic";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your ticket" };

export default async function TicketPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const ticket = getTicket(ref.toUpperCase());
  const train = ticket ? getTrain(ticket.trainId) : undefined;
  if (!ticket || !train) notFound();

  const dep = train.stops[stopIndex(train, ticket.from)].at;
  const arr = train.stops[stopIndex(train, ticket.to)].at;
  const qr = await QRCode.toString(`RAILGO|${ticket.ref}`, { type: "svg", margin: 0, width: 168 });
  const cancelled = ticket.status === "cancelled";
  const live = trainState(train, ticket.date);
  const fi = stopIndex(train, ticket.from);
  const ti = stopIndex(train, ticket.to);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {!cancelled && live.cancelled && (
        <p role="alert" className="rounded-md bg-red-50 p-4 font-semibold text-bad">
          This train is cancelled{live.note ? `: ${live.note}` : ""}. Cancel the booking below for a refund, or search for another departure.
        </p>
      )}
      {!cancelled && !live.cancelled && live.delay >= 5 && live.status !== "arrived" && (
        <p role="status" className="rounded-md bg-amber-50 p-4 font-semibold text-late">
          Delayed {live.delay} min. New times: departs {fmt(live.stops[fi].at)}, arrives {fmt(live.stops[ti].at)}.{live.note ? ` ${live.note}` : ""}
        </p>
      )}
      {cancelled && (
        <p role="status" className="rounded-md bg-red-50 p-4 font-semibold text-bad">
          This booking is cancelled. Refund: {ticket.refund} MAD.
        </p>
      )}
      <article className={`panel overflow-hidden ${cancelled ? "opacity-60" : ""}`}>
        <div className="flex items-center justify-between bg-brand p-4 text-white">
          <span className="text-lg font-extrabold">RailGo ticket</span>
          <span className="tnum font-mono text-lg font-bold">{ticket.ref}</span>
        </div>
        <div className="grid gap-6 p-5 sm:grid-cols-[1fr_auto]">
          <div className="space-y-4">
            <div>
              <div className="text-2xl font-extrabold">{stationName(ticket.from)} to {stationName(ticket.to)}</div>
              <div className="text-slate-700">{prettyDate(ticket.date)}</div>
            </div>
            <div className="tnum flex gap-8 text-3xl font-bold">
              <div>{fmt(dep)}<div className="text-sm font-normal text-slate-600">Departs</div></div>
              <div>{fmt(arr)}<div className="text-sm font-normal text-slate-600">Arrives</div></div>
            </div>
            <div className="text-slate-700">{trainLabel(train)}, {ticket.cls === "first" ? "First" : "Second"} class</div>
          </div>
          <div className="justify-self-start rounded border border-line p-2 sm:justify-self-end" role="img" dangerouslySetInnerHTML={{ __html: qr }} aria-label={`QR code for ${ticket.ref}`} />
        </div>
        <table className="w-full border-t border-line text-left">
          <thead className="text-sm text-slate-600"><tr><th className="p-3">Passenger</th><th className="p-3">Fare</th><th className="p-3">Seat</th></tr></thead>
          <tbody>
            {ticket.passengers.map((p) => (
              <tr key={p.seat} className="border-t border-line">
                <td className="p-3 font-semibold">{p.name}</td>
                <td className="p-3">{PAX_LABEL[p.type].split(" (")[0]}</td>
                <td className="p-3 font-bold">{p.seat}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex justify-between border-t border-line p-4 text-lg font-bold">
          <span>Total paid</span><span className="tnum">{ticket.total} MAD</span>
        </div>
      </article>
      {!cancelled && (
        <div className="no-print flex flex-wrap items-start gap-3">
          <PrintButton />
          {canCancel(ticket) && <CancelButton refCode={ticket.ref} />}
        </div>
      )}
    </div>
  );
}
