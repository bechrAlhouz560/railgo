import type { Status } from "@/lib/traffic";

const styles = {
  scheduled: "bg-slate-100 text-slate-700",
  boarding: "bg-sky-100 text-sky-800",
  running: "bg-emerald-100 text-emerald-800",
  arrived: "bg-slate-100 text-slate-500",
  cancelled: "bg-red-100 text-red-700",
  delayed: "bg-amber-100 text-amber-900",
} as const;

export default function StatusBadge({ status, delay }: { status: Status; delay: number }) {
  const delayed = delay >= 5 && status !== "cancelled" && status !== "arrived";
  const key = delayed ? "delayed" : status;
  const label = status === "cancelled" ? "Cancelled"
    : delayed ? `Delayed ${delay} min`
    : status === "running" ? "On the move"
    : status[0].toUpperCase() + status.slice(1);
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold ${styles[key]}`}>{label}</span>;
}
