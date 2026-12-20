import { NextResponse } from "next/server";
import { createTicket } from "@/lib/booking";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const r = createTicket(body);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ ref: r.ticket.ref }, { status: 201 });
}
