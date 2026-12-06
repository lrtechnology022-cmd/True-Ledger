import { NextResponse } from "next/server";
import { storageKind } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const GET = () => NextResponse.json({ ok: true, storage: storageKind() });
