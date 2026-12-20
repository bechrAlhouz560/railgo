import { NextResponse } from "next/server";
import { cancelTicket } from "@/lib/booking";

export const dynamic = "force-dynamic";

export async function DELETE(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const body = (await req.json().catch(() => ({}))) as { email?: string };
  const r = cancelTicket(ref.toUpperCase(), body.email ?? "");
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json({ refund: r.refund });
}
