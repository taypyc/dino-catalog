import { NextRequest, NextResponse } from "next/server";
import { getDinosaurBySlug } from "@/lib/catalog-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const data = await getDinosaurBySlug(slug);
    if (!data) {
      return NextResponse.json({ error: "Specimen not found" }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/dinosaurs/[slug] error:", err);
    return NextResponse.json(
      { error: "Failed to load specimen details" },
      { status: 500 }
    );
  }
}
