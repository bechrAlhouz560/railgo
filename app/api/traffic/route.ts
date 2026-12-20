import { NextResponse } from "next/server";
import { snapshot } from "@/lib/traffic";

export const dynamic = "force-dynamic";
export const GET = () => NextResponse.json(snapshot(), { headers: { "Cache-Control": "no-store" } });
