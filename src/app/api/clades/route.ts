import { NextResponse } from "next/server";
import { listClades } from "@/lib/catalog-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await listClades();
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/clades error:", err);
    return NextResponse.json(
      { error: "Failed to load clades" },
      { status: 500 }
    );
  }
}
