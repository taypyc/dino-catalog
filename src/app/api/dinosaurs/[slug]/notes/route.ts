import { NextRequest, NextResponse } from "next/server";
import { addSpecimenNote } from "@/lib/catalog-service";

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

    const note = await addSpecimenNote(slug, authorName, noteText);
    if (!note) {
      return NextResponse.json({ error: "Specimen not found" }, { status: 404 });
    }

    return NextResponse.json({ note }, { status: 201 });
  } catch (err) {
    console.error("POST /api/dinosaurs/[slug]/notes error:", err);
    return NextResponse.json(
      { error: "Failed to save note" },
      { status: 500 }
    );
  }
}
