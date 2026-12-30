import { SEED_CLADES, SEED_DINOSAURS, SEED_NOTES } from "./catalog-data";
import { ensureDatabaseReady, hasDatabaseConfigured, query } from "./db";
import type {
  CatalogStats,
  Clade,
  DietType,
  DinoOrder,
  Dinosaur,
  GeologicalPeriod,
  SpecimenNote,
  StorageMode,
} from "./types";

export interface DinosaurFilters {
  q?: string;
  order?: string;
  period?: string;
  diet?: string;
  clade?: string;
  sort?: string;
  includeNonDinos?: boolean;
}

export interface CreateDinosaurInput {
  name_en: string;
  name_uk?: string;
  scientific_name?: string;
  clade_slug: string;
  period: string;
  era_mya?: string;
  diet: string;
  length_m: number;
  height_m?: number;
  weight_kg?: number;
  region_en?: string;
  region_uk?: string;
  summary_en: string;
  summary_uk?: string;
  key_feature_en?: string;
  key_feature_uk?: string;
  image_url?: string;
}

interface MemoryStore {
  clades: Clade[];
  dinosaurs: Dinosaur[];
  notes: SpecimenNote[];
  nextDinoId: number;
  nextNoteId: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __dinoMemoryStore: MemoryStore | undefined;
}

function getMemoryStore(): MemoryStore {
  if (!globalThis.__dinoMemoryStore) {
    const clades: Clade[] = SEED_CLADES.map((c, idx) => ({
      ...c,
      id: idx + 1,
    }));
    const cladeBySlug = new Map(clades.map((c) => [c.slug, c]));

    const dinosaurs: Dinosaur[] = SEED_DINOSAURS.map((d, idx) => {
      const clade = cladeBySlug.get(d.clade_slug)!;
      return {
        id: idx + 1,
        slug: d.slug,
        name_en: d.name_en,
        name_uk: d.name_uk,
        scientific_name: d.scientific_name,
        clade_id: clade.id,
        clade_slug: clade.slug,
        clade_name_en: clade.name_en,
        clade_name_uk: clade.name_uk,
        parent_group_en: clade.parent_group_en,
        parent_group_uk: clade.parent_group_uk,
        dino_order: d.dino_order,
        is_dinosaur: d.is_dinosaur,
        period: d.period,
        era_mya: d.era_mya,
        diet: d.diet,
        length_m: d.length_m,
        height_m: d.height_m,
        weight_kg: d.weight_kg,
        region_en: d.region_en,
        region_uk: d.region_uk,
        summary_en: d.summary_en,
        summary_uk: d.summary_uk,
        key_feature_en: d.key_feature_en,
        key_feature_uk: d.key_feature_uk,
        notable_genera: [...d.notable_genera],
        image_url: d.image_url,
        skeleton_image_url: d.skeleton_image_url,
        featured: d.featured,
        likes_count: d.likes_count,
        created_at: new Date().toISOString(),
      };
    });

    const dinoBySlug = new Map(dinosaurs.map((d) => [d.slug, d]));
    const notes: SpecimenNote[] = [];
    SEED_NOTES.forEach((n, idx) => {
      const dino = dinoBySlug.get(n.slug);
      if (dino) {
        notes.push({
          id: idx + 1,
          dinosaur_id: dino.id,
          author_name: n.author_name,
          note_text: n.note_text,
          created_at: new Date().toISOString(),
        });
      }
    });

    globalThis.__dinoMemoryStore = {
      clades,
      dinosaurs,
      notes,
      nextDinoId: dinosaurs.length + 1,
      nextNoteId: notes.length + 1,
    };
  }
  return globalThis.__dinoMemoryStore;
}

async function canUsePostgres(): Promise<boolean> {
  if (!hasDatabaseConfigured()) return false;
  await ensureDatabaseReady();
  return true;
}

const SORT_MAP: Record<string, string> = {
  featured: "d.featured DESC, d.is_dinosaur DESC, c.sort_order ASC, d.id ASC",
  length_desc: "d.length_m DESC, d.name_en ASC",
  weight_desc: "d.weight_kg DESC, d.name_en ASC",
  likes_desc: "d.likes_count DESC, d.name_en ASC",
  name_asc: "d.name_en ASC",
};

export async function listDinosaurs(filters: DinosaurFilters = {}): Promise<{
  dinosaurs: Dinosaur[];
  stats: CatalogStats;
  storageMode: StorageMode;
}> {
  const q = (filters.q || "").trim();
  const order = (filters.order || "").trim();
  const period = (filters.period || "").trim();
  const diet = (filters.diet || "").trim();
  const clade = (filters.clade || "").trim();
  const sortKey = (filters.sort || "featured").trim();
  const includeNonDinos = filters.includeNonDinos !== false;

  if (await canUsePostgres()) {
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

    const [dinosRes, statsRes] = await Promise.all([
      query(
        `
        SELECT
          d.id, d.slug, d.name_en, d.name_uk, d.scientific_name,
          d.clade_id, c.slug AS clade_slug,
          c.name_en AS clade_name_en, c.name_uk AS clade_name_uk,
          c.parent_group_en, c.parent_group_uk,
          d.dino_order, d.is_dinosaur, d.period, d.era_mya, d.diet,
          d.length_m::float AS length_m, d.height_m::float AS height_m,
          d.weight_kg, d.region_en, d.region_uk,
          d.summary_en, d.summary_uk, d.key_feature_en, d.key_feature_uk,
          d.notable_genera, d.image_url, d.skeleton_image_url,
          d.featured, d.likes_count, d.created_at::text AS created_at,
          (SELECT COUNT(*)::int FROM specimen_notes sn WHERE sn.dinosaur_id = d.id) AS notes_count
        FROM dinosaurs d
        JOIN clades c ON c.id = d.clade_id
        ${whereClause}
        ORDER BY ${orderBy}
        `,
        params
      ),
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

    return {
      dinosaurs: dinosRes.rows as unknown as Dinosaur[],
      stats: statsRes.rows[0] as unknown as CatalogStats,
      storageMode: "postgresql",
    };
  }

  // Fallback demo store (e.g. Vercel preview before connecting a Postgres database)
  const store = getMemoryStore();
  const cladeSortById = new Map(store.clades.map((c) => [c.id, c.sort_order]));
  const lowerQ = q.toLowerCase();

  let filtered = store.dinosaurs.filter((d) => {
    if (!includeNonDinos && !d.is_dinosaur) return false;
    if (order && d.dino_order !== order) return false;
    if (period && d.period !== period) return false;
    if (diet && d.diet !== diet) return false;
    if (clade && d.clade_slug !== clade) return false;
    if (lowerQ) {
      const hay = [
        d.name_en,
        d.name_uk,
        d.scientific_name,
        d.summary_en,
        d.summary_uk,
        d.clade_name_en,
        d.clade_name_uk,
        ...d.notable_genera,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(lowerQ)) return false;
    }
    return true;
  });

  filtered = filtered.map((d) => ({
    ...d,
    notes_count: store.notes.filter((n) => n.dinosaur_id === d.id).length,
  }));

  filtered.sort((a, b) => {
    if (sortKey === "length_desc") return b.length_m - a.length_m || a.name_en.localeCompare(b.name_en);
    if (sortKey === "weight_desc") return b.weight_kg - a.weight_kg || a.name_en.localeCompare(b.name_en);
    if (sortKey === "likes_desc") return b.likes_count - a.likes_count || a.name_en.localeCompare(b.name_en);
    if (sortKey === "name_asc") return a.name_en.localeCompare(b.name_en);
    return (
      Number(b.featured) - Number(a.featured) ||
      Number(b.is_dinosaur) - Number(a.is_dinosaur) ||
      (cladeSortById.get(a.clade_id) ?? 0) - (cladeSortById.get(b.clade_id) ?? 0) ||
      a.id - b.id
    );
  });

  const stats: CatalogStats = {
    total_specimens: store.dinosaurs.length,
    true_dinosaurs: store.dinosaurs.filter((d) => d.is_dinosaur).length,
    non_dinosaurs: store.dinosaurs.filter((d) => !d.is_dinosaur).length,
    total_clades: store.clades.filter((c) => c.dino_order !== "Non-Dinosaur").length,
    max_length_m: Math.max(0, ...store.dinosaurs.map((d) => d.length_m)),
    total_likes: store.dinosaurs.reduce((sum, d) => sum + d.likes_count, 0),
  };

  return { dinosaurs: filtered, stats, storageMode: "demo" };
}

export async function listClades(): Promise<{ clades: Clade[]; storageMode: StorageMode }> {
  if (await canUsePostgres()) {
    const { rows } = await query(`
      SELECT c.*, COUNT(d.id)::int AS specimen_count
      FROM clades c
      LEFT JOIN dinosaurs d ON d.clade_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `);
    return { clades: rows as unknown as Clade[], storageMode: "postgresql" };
  }

  const store = getMemoryStore();
  const clades = store.clades.map((c) => ({
    ...c,
    specimen_count: store.dinosaurs.filter((d) => d.clade_id === c.id).length,
  }));
  return { clades, storageMode: "demo" };
}

export async function getDinosaurBySlug(slug: string): Promise<{
  dinosaur: Dinosaur;
  notes: SpecimenNote[];
  storageMode: StorageMode;
} | null> {
  if (await canUsePostgres()) {
    const dinoRes = await query(
      `SELECT
        d.*,
        d.length_m::float AS length_m,
        d.height_m::float AS height_m,
        d.created_at::text AS created_at,
        c.slug AS clade_slug,
        c.name_en AS clade_name_en,
        c.name_uk AS clade_name_uk,
        c.parent_group_en,
        c.parent_group_uk
      FROM dinosaurs d
      JOIN clades c ON c.id = d.clade_id
      WHERE d.slug = $1`,
      [slug]
    );
    if (dinoRes.rows.length === 0) return null;

    const specimen = dinoRes.rows[0] as unknown as Dinosaur;
    const notesRes = await query(
      `SELECT id, dinosaur_id, author_name, note_text, created_at::text AS created_at
       FROM specimen_notes
       WHERE dinosaur_id = $1
       ORDER BY created_at DESC`,
      [specimen.id]
    );
    return {
      dinosaur: specimen,
      notes: notesRes.rows as unknown as SpecimenNote[],
      storageMode: "postgresql",
    };
  }

  const store = getMemoryStore();
  const dino = store.dinosaurs.find((d) => d.slug === slug);
  if (!dino) return null;
  const notes = store.notes
    .filter((n) => n.dinosaur_id === dino.id)
    .sort((a, b) => b.id - a.id);
  return { dinosaur: dino, notes, storageMode: "demo" };
}

export async function createDinosaur(input: CreateDinosaurInput): Promise<{
  id: number;
  slug: string;
  storageMode: StorageMode;
}> {
  const nameEn = String(input.name_en || "").trim();
  const nameUk = String(input.name_uk || nameEn).trim();
  const scientificName = String(input.scientific_name || nameEn).trim();
  const cladeSlug = String(input.clade_slug || "tyrannosauroidea").trim();
  const period = String(input.period || "Cretaceous").trim() as GeologicalPeriod;
  const eraMya = String(input.era_mya || "75–66 MYA").trim();
  const diet = String(input.diet || "Herbivore").trim() as DietType;
  const lengthM = Number(input.length_m);
  const heightM = Number(input.height_m);
  const weightKg = Math.round(Number(input.weight_kg));
  const regionEn = String(input.region_en || "Global").trim();
  const regionUk = String(input.region_uk || regionEn).trim();
  const summaryEn = String(input.summary_en || "").trim();
  const summaryUk = String(input.summary_uk || summaryEn).trim();
  const keyFeatureEn = String(input.key_feature_en || "User-contributed fossil specimen").trim();
  const keyFeatureUk = String(input.key_feature_uk || keyFeatureEn).trim();
  const rawImg = String(input.image_url || "/images/allosaurus.png").trim();
  const safeImage = rawImg.startsWith("/images/") ? rawImg : "/images/allosaurus.png";
  const finalHeight =
    Number.isNaN(heightM) || heightM <= 0
      ? Math.max(0.5, Number((lengthM * 0.35).toFixed(2)))
      : heightM;
  const finalWeight = Number.isNaN(weightKg) || weightKg <= 0 ? 500 : weightKg;

  const baseSlug = nameEn
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const slug = `${baseSlug || "specimen"}-${Date.now().toString(36)}`;

  if (await canUsePostgres()) {
    const cladeRes = await query<{ id: number; dino_order: DinoOrder }>(
      "SELECT id, dino_order FROM clades WHERE slug = $1",
      [cladeSlug]
    );
    if (cladeRes.rows.length === 0) {
      throw new Error("CLADE_NOT_FOUND");
    }
    const clade = cladeRes.rows[0];
    const insertRes = await query<{ id: number; slug: string }>(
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
        finalHeight,
        finalWeight,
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
    return {
      id: insertRes.rows[0].id,
      slug: insertRes.rows[0].slug,
      storageMode: "postgresql",
    };
  }

  const store = getMemoryStore();
  const clade = store.clades.find((c) => c.slug === cladeSlug);
  if (!clade) throw new Error("CLADE_NOT_FOUND");

  const id = store.nextDinoId++;
  store.dinosaurs.push({
    id,
    slug,
    name_en: nameEn,
    name_uk: nameUk,
    scientific_name: scientificName,
    clade_id: clade.id,
    clade_slug: clade.slug,
    clade_name_en: clade.name_en,
    clade_name_uk: clade.name_uk,
    parent_group_en: clade.parent_group_en,
    parent_group_uk: clade.parent_group_uk,
    dino_order: clade.dino_order,
    is_dinosaur: clade.dino_order !== "Non-Dinosaur",
    period,
    era_mya: eraMya,
    diet,
    length_m: lengthM,
    height_m: finalHeight,
    weight_kg: finalWeight,
    region_en: regionEn,
    region_uk: regionUk,
    summary_en: summaryEn,
    summary_uk: summaryUk,
    key_feature_en: keyFeatureEn,
    key_feature_uk: keyFeatureUk,
    notable_genera: [nameEn],
    image_url: safeImage,
    skeleton_image_url: null,
    featured: false,
    likes_count: 1,
    created_at: new Date().toISOString(),
  });

  return { id, slug, storageMode: "demo" };
}

export async function incrementLike(slug: string): Promise<number | null> {
  if (await canUsePostgres()) {
    const res = await query<{ likes_count: number }>(
      `UPDATE dinosaurs SET likes_count = likes_count + 1 WHERE slug = $1 RETURNING likes_count`,
      [slug]
    );
    return res.rows[0]?.likes_count ?? null;
  }

  const store = getMemoryStore();
  const dino = store.dinosaurs.find((d) => d.slug === slug);
  if (!dino) return null;
  dino.likes_count += 1;
  return dino.likes_count;
}

export async function addSpecimenNote(
  slug: string,
  authorName: string,
  noteText: string
): Promise<SpecimenNote | null> {
  if (await canUsePostgres()) {
    const dinoRes = await query<{ id: number }>(
      "SELECT id FROM dinosaurs WHERE slug = $1",
      [slug]
    );
    if (dinoRes.rows.length === 0) return null;

    const insertRes = await query(
      `INSERT INTO specimen_notes (dinosaur_id, author_name, note_text)
       VALUES ($1, $2, $3)
       RETURNING id, dinosaur_id, author_name, note_text, created_at::text AS created_at`,
      [dinoRes.rows[0].id, authorName, noteText]
    );
    return insertRes.rows[0] as unknown as SpecimenNote;
  }

  const store = getMemoryStore();
  const dino = store.dinosaurs.find((d) => d.slug === slug);
  if (!dino) return null;

  const note: SpecimenNote = {
    id: store.nextNoteId++,
    dinosaur_id: dino.id,
    author_name: authorName,
    note_text: noteText,
    created_at: new Date().toISOString(),
  };
  store.notes.unshift(note);
  return note;
}

export async function getHealth(): Promise<{
  ok: boolean;
  storageMode: StorageMode;
  database: string;
  server_time: string;
  pg_version: string | null;
  total_specimens: number;
  total_clades: number;
}> {
  if (await canUsePostgres()) {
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
    return {
      ok: true,
      storageMode: "postgresql",
      database: "PostgreSQL",
      ...res.rows[0],
    };
  }

  const store = getMemoryStore();
  return {
    ok: true,
    storageMode: "demo",
    database: "In-Memory Demo (connect POSTGRES_URL or DATABASE_URL for persistence)",
    server_time: new Date().toISOString(),
    pg_version: null,
    total_specimens: store.dinosaurs.length,
    total_clades: store.clades.length,
  };
}
