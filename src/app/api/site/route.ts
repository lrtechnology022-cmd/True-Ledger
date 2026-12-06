import { NextResponse } from "next/server";
import { handle } from "@/lib/auth";
import { getSite } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const GET = handle(async () => NextResponse.json(await getSite(), { headers: { "cache-control": "no-store" } }));
