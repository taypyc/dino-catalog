import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const res = await query<{ likes_count: number }>(
      `UPDATE dinosaurs
       SET likes_count = likes_count + 1
       WHERE slug = $1
       RETURNING likes_count`,
      [slug]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Specimen not found" }, { status: 404 });
    }

    return NextResponse.json({ likes_count: res.rows[0].likes_count });
  } catch (err) {
    console.error("POST /api/dinosaurs/[slug]/like error:", err);
    return NextResponse.json(
      { error: "Failed to record like in PostgreSQL" },
      { status: 500 }
    );
  }
}
