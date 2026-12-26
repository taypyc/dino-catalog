import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const authorName = String(body.author_name || "").trim().slice(0, 80);
    const noteText = String(body.note_text || "").trim().slice(0, 800);

    if (!authorName || !noteText) {
      return NextResponse.json(
        { error: "Author name and note text are required." },
        { status: 400 }
      );
    }

    const dinoRes = await query<{ id: number }>(
      `SELECT id FROM dinosaurs WHERE slug = $1`,
      [slug]
    );
    if (dinoRes.rows.length === 0) {
      return NextResponse.json({ error: "Specimen not found" }, { status: 404 });
    }

    const insertRes = await query(
      `INSERT INTO specimen_notes (dinosaur_id, author_name, note_text)
       VALUES ($1, $2, $3)
       RETURNING id, dinosaur_id, author_name, note_text, created_at`,
      [dinoRes.rows[0].id, authorName, noteText]
    );

    return NextResponse.json({ note: insertRes.rows[0] }, { status: 201 });
  } catch (err) {
    console.error("POST /api/dinosaurs/[slug]/notes error:", err);
    return NextResponse.json(
      { error: "Failed to save note to PostgreSQL" },
      { status: 500 }
    );
  }
}
