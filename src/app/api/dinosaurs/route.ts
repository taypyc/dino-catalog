import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SORT_MAP: Record<string, string> = {
  featured: "d.featured DESC, d.is_dinosaur DESC, c.sort_order ASC, d.id ASC",
  length_desc: "d.length_m DESC, d.name_en ASC",
  weight_desc: "d.weight_kg DESC, d.name_en ASC",
  likes_desc: "d.likes_count DESC, d.name_en ASC",
  name_asc: "d.name_en ASC",
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    const order = (searchParams.get("order") || "").trim();
    const period = (searchParams.get("period") || "").trim();
    const diet = (searchParams.get("diet") || "").trim();
    const clade = (searchParams.get("clade") || "").trim();
    const sortKey = (searchParams.get("sort") || "featured").trim();
    const includeNonDinos = searchParams.get("includeNonDinos") !== "false";

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!includeNonDinos) {
      conditions.push("d.is_dinosaur = TRUE");
    }

    if (order && ["Saurischia", "Ornithischia", "Non-Dinosaur"].includes(order)) {
      params.push(order);
      conditions.push(`d.dino_order = $${params.length}`);
    }

    if (period && ["Permian", "Triassic", "Jurassic", "Cretaceous"].includes(period)) {
      params.push(period);
      conditions.push(`d.period = $${params.length}`);
    }

    if (diet && ["Carnivore", "Herbivore", "Omnivore", "Piscivore"].includes(diet)) {
      params.push(diet);
      conditions.push(`d.diet = $${params.length}`);
    }

    if (clade) {
      params.push(clade);
      conditions.push(`c.slug = $${params.length}`);
    }

    if (q) {
      params.push(`%${q}%`);
      const p = `$${params.length}`;
      conditions.push(`(
        d.name_en ILIKE ${p}
        OR d.name_uk ILIKE ${p}
        OR d.scientific_name ILIKE ${p}
        OR d.summary_en ILIKE ${p}
        OR d.summary_uk ILIKE ${p}
        OR c.name_en ILIKE ${p}
        OR c.name_uk ILIKE ${p}
        OR array_to_string(d.notable_genera, ' ') ILIKE ${p}
      )`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderBy = SORT_MAP[sortKey] || SORT_MAP.featured;

    const sql = `
      SELECT
        d.id,
        d.slug,
        d.name_en,
        d.name_uk,
        d.scientific_name,
        d.clade_id,
        c.slug AS clade_slug,
        c.name_en AS clade_name_en,
        c.name_uk AS clade_name_uk,
        c.parent_group_en,
        c.parent_group_uk,
        d.dino_order,
        d.is_dinosaur,
        d.period,
        d.era_mya,
        d.diet,
        d.length_m::float AS length_m,
        d.height_m::float AS height_m,
        d.weight_kg,
        d.region_en,
        d.region_uk,
        d.summary_en,
        d.summary_uk,
        d.key_feature_en,
        d.key_feature_uk,
        d.notable_genera,
        d.image_url,
        d.skeleton_image_url,
        d.featured,
        d.likes_count,
        d.created_at,
        (SELECT COUNT(*)::int FROM specimen_notes sn WHERE sn.dinosaur_id = d.id) AS notes_count
      FROM dinosaurs d
      JOIN clades c ON c.id = d.clade_id
      ${whereClause}
      ORDER BY ${orderBy}
    `;

    const [dinosRes, statsRes] = await Promise.all([
      query(sql, params),
      query(`
        SELECT
          COUNT(*)::int AS total_specimens,
          COUNT(*) FILTER (WHERE is_dinosaur = TRUE)::int AS true_dinosaurs,
          COUNT(*) FILTER (WHERE is_dinosaur = FALSE)::int AS non_dinosaurs,
          (SELECT COUNT(*)::int FROM clades WHERE dino_order != 'Non-Dinosaur') AS total_clades,
          COALESCE(MAX(length_m)::float, 0) AS max_length_m,
          COALESCE(SUM(likes_count)::int, 0) AS total_likes
        FROM dinosaurs
      `),
    ]);

    return NextResponse.json({
      dinosaurs: dinosRes.rows,
      stats: statsRes.rows[0],
    });
  } catch (err) {
    console.error("GET /api/dinosaurs error:", err);
    return NextResponse.json(
      { error: "Failed to query dinosaurs from PostgreSQL" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const nameEn = String(body.name_en || "").trim();
    const nameUk = String(body.name_uk || nameEn).trim();
    const scientificName = String(body.scientific_name || nameEn).trim();
    const cladeSlug = String(body.clade_slug || "tyrannosauroidea").trim();
    const period = String(body.period || "Cretaceous").trim();
    const eraMya = String(body.era_mya || "75–66 MYA").trim();
    const diet = String(body.diet || "Herbivore").trim();
    const lengthM = Number(body.length_m);
    const heightM = Number(body.height_m);
    const weightKg = Math.round(Number(body.weight_kg));
    const regionEn = String(body.region_en || "Global").trim();
    const regionUk = String(body.region_uk || regionEn).trim();
    const summaryEn = String(body.summary_en || "").trim();
    const summaryUk = String(body.summary_uk || summaryEn).trim();
    const keyFeatureEn = String(body.key_feature_en || "User-contributed fossil specimen").trim();
    const keyFeatureUk = String(body.key_feature_uk || keyFeatureEn).trim();
    const imageUrl = String(body.image_url || "/images/tyrannosaurus.jpg").trim();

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

    const cladeRes = await query<{ id: number; dino_order: string }>(
      `SELECT id, dino_order FROM clades WHERE slug = $1`,
      [cladeSlug]
    );
    if (cladeRes.rows.length === 0) {
      return NextResponse.json({ error: "Clade not found." }, { status: 400 });
    }
    const clade = cladeRes.rows[0];
    const baseSlug = nameEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const slug = `${baseSlug || "specimen"}-${Date.now().toString(36)}`;

    const safeImage = imageUrl.startsWith("/images/") ? imageUrl : "/images/allosaurus.png";

    const insertRes = await query(
      `INSERT INTO dinosaurs (
        slug, name_en, name_uk, scientific_name, clade_id, dino_order, is_dinosaur,
        period, era_mya, diet, length_m, height_m, weight_kg,
        region_en, region_uk, summary_en, summary_uk,
        key_feature_en, key_feature_uk, notable_genera,
        image_url, skeleton_image_url, featured, likes_count
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,
        $8,$9,$10,$11,$12,$13,
        $14,$15,$16,$17,
        $18,$19,$20,
        $21,NULL,FALSE,1
      )
      RETURNING id, slug`,
      [
        slug,
        nameEn,
        nameUk,
        scientificName,
        clade.id,
        clade.dino_order,
        clade.dino_order !== "Non-Dinosaur",
        period,
        eraMya,
        diet,
        lengthM,
        Number.isNaN(heightM) || heightM <= 0 ? Math.max(0.5, Number((lengthM * 0.35).toFixed(2))) : heightM,
        Number.isNaN(weightKg) || weightKg <= 0 ? 500 : weightKg,
        regionEn,
        regionUk,
        summaryEn,
        summaryUk,
        keyFeatureEn,
        keyFeatureUk,
        [nameEn],
        safeImage,
      ]
    );

    return NextResponse.json(
      { ok: true, id: insertRes.rows[0].id, slug: insertRes.rows[0].slug },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/dinosaurs error:", err);
    return NextResponse.json(
      { error: "Failed to insert dinosaur into PostgreSQL" },
      { status: 500 }
    );
  }
}
