import { NextRequest, NextResponse } from "next/server";
import { createDinosaur, listDinosaurs } from "@/lib/catalog-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const data = await listDinosaurs({
      q: searchParams.get("q") || "",
      order: searchParams.get("order") || "",
      period: searchParams.get("period") || "",
      diet: searchParams.get("diet") || "",
      clade: searchParams.get("clade") || "",
      sort: searchParams.get("sort") || "featured",
      includeNonDinos: searchParams.get("includeNonDinos") !== "false",
    });

    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/dinosaurs error:", err);
    return NextResponse.json(
      { error: "Failed to query dinosaurs" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const nameEn = String(body.name_en || "").trim();
    const summaryEn = String(body.summary_en || "").trim();
    const lengthM = Number(body.length_m);
    const period = String(body.period || "Cretaceous").trim();
    const diet = String(body.diet || "Herbivore").trim();

    if (!nameEn || !summaryEn || Number.isNaN(lengthM) || lengthM <= 0) {
      return NextResponse.json(
        { error: "Please provide valid name, positive length, and description." },
        { status: 400 }
      );
    }

    if (!["Permian", "Triassic", "Jurassic", "Cretaceous"].includes(period)) {
      return NextResponse.json({ error: "Invalid geological period." }, { status: 400 });
    }
    if (!["Carnivore", "Herbivore", "Omnivore", "Piscivore"].includes(diet)) {
      return NextResponse.json({ error: "Invalid diet type." }, { status: 400 });
    }

    const created = await createDinosaur({
      ...body,
      name_en: nameEn,
      summary_en: summaryEn,
      length_m: lengthM,
      period,
      diet,
    });

    return NextResponse.json({ ok: true, ...created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "CLADE_NOT_FOUND") {
      return NextResponse.json({ error: "Clade not found." }, { status: 400 });
    }
    console.error("POST /api/dinosaurs error:", err);
    return NextResponse.json(
      { error: "Failed to insert dinosaur" },
      { status: 500 }
    );
  }
}
