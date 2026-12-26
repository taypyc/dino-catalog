import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const dinoRes = await query(
      `SELECT
        d.*,
        d.length_m::float AS length_m,
        d.height_m::float AS height_m,
        c.slug AS clade_slug,
        c.name_en AS clade_name_en,
        c.name_uk AS clade_name_uk,
        c.parent_group_en,
        c.parent_group_uk,
        c.description_en AS clade_description_en,
        c.description_uk AS clade_description_uk
      FROM dinosaurs d
      JOIN clades c ON c.id = d.clade_id
      WHERE d.slug = $1`,
      [slug]
    );

    if (dinoRes.rows.length === 0) {
      return NextResponse.json({ error: "Specimen not found" }, { status: 404 });
    }

    const specimen = dinoRes.rows[0];
    const notesRes = await query(
      `SELECT id, dinosaur_id, author_name, note_text, created_at
       FROM specimen_notes
       WHERE dinosaur_id = $1
       ORDER BY created_at DESC`,
      [specimen.id]
    );

    return NextResponse.json({
      dinosaur: specimen,
      notes: notesRes.rows,
    });
  } catch (err) {
    console.error("GET /api/dinosaurs/[slug] error:", err);
    return NextResponse.json(
      { error: "Failed to load specimen details" },
      { status: 500 }
    );
  }
}
