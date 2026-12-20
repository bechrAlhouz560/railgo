"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function CancelButton({ refCode }: { refCode: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function cancel(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch(`/api/tickets/${refCode}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await r.json();
    setBusy(false);
    if (!r.ok) return setError(data.error ?? "Could not cancel.");
    router.refresh();
  }

  if (!open) return <button onClick={() => setOpen(true)} className="btn btn-ghost">Cancel booking</button>;
  return (
    <form onSubmit={cancel} className="panel max-w-md space-y-3 p-4">
      <p className="text-sm">Enter the booking email to confirm. You get 90% of the fare back.</p>
      <input type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Booking email" />
      {error && <p role="alert" className="text-sm font-semibold text-bad">{error}</p>}
      <div className="flex gap-2">
        <button className="btn bg-bad text-white" disabled={busy}>{busy ? "Cancelling..." : "Cancel this booking"}</button>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost">Keep it</button>
      </div>
    </form>
  );
}
