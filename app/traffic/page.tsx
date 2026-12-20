import LiveBoard from "@/components/LiveBoard";
import { snapshot } from "@/lib/traffic";

export const dynamic = "force-dynamic";
export const metadata = { title: "Live traffic" };

export default function TrafficPage() {
  return (
    <div>
      <h1 className="mb-1 text-3xl font-extrabold">Live traffic</h1>
      <p className="mb-6 text-slate-700">Positions, delays and departures across the network. Updates every 10 seconds.</p>
      <LiveBoard initial={snapshot()} />
    </div>
  );
}
