import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const res = await query<{
      server_time: string;
      pg_version: string;
      total_specimens: number;
      total_clades: number;
    }>(`
      SELECT
        NOW()::text AS server_time,
        split_part(version(), ' ', 2) AS pg_version,
        (SELECT COUNT(*)::int FROM dinosaurs) AS total_specimens,
        (SELECT COUNT(*)::int FROM clades) AS total_clades
    `);
    return NextResponse.json({
      ok: true,
      database: "PostgreSQL",
      ...res.rows[0],
    });
  } catch (err) {
    console.error("Health check error:", err);
    return NextResponse.json(
      { ok: false, error: "PostgreSQL connection failed" },
      { status: 500 }
    );
  }
}
