import { NextRequest, NextResponse } from "next/server";
import { incrementLike } from "@/lib/catalog-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const likesCount = await incrementLike(slug);
    if (likesCount === null) {
      return NextResponse.json({ error: "Specimen not found" }, { status: 404 });
    }
    return NextResponse.json({ likes_count: likesCount });
  } catch (err) {
    console.error("POST /api/dinosaurs/[slug]/like error:", err);
    return NextResponse.json(
      { error: "Failed to record like" },
      { status: 500 }
    );
  }
}
