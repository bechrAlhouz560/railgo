import { NextResponse } from "next/server";
import { stations } from "@/lib/network";

export const GET = () => NextResponse.json(stations);
