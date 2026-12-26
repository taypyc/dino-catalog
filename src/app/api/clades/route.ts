import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { rows } = await query(`
      SELECT
        c.*,
        COUNT(d.id)::int AS specimen_count
      FROM clades c
      LEFT JOIN dinosaurs d ON d.clade_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `);
    return NextResponse.json({ clades: rows });
  } catch (err) {
    console.error("GET /api/clades error:", err);
    return NextResponse.json(
      { error: "Failed to load clades from PostgreSQL" },
      { status: 500 }
    );
  }
}
