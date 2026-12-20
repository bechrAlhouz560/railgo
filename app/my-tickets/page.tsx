import { redirect } from "next/navigation";
import { getTicket } from "@/lib/db";

export const metadata = { title: "Find my ticket" };

async function lookup(formData: FormData) {
  "use server";
  const ref = String(formData.get("ref") ?? "").trim().toUpperCase();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const t = getTicket(ref);
  if (t && t.email === email) redirect(`/ticket/${t.ref}`);
  redirect("/my-tickets?error=1");
}

export default async function MyTickets({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-3xl font-extrabold">Find my ticket</h1>
      <form action={lookup} className="panel space-y-4 p-5">
        {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm font-semibold text-bad">No booking matches that reference and email. Check both and try again.</p>}
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Booking reference</span>
          <input name="ref" className="field font-mono uppercase" placeholder="RG7K2M9X" required />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Email used to book</span>
          <input name="email" type="email" className="field" required />
        </label>
        <button className="btn btn-primary w-full">Show ticket</button>
      </form>
    </div>
  );
}
