import { query } from "@/lib/db";
import type { CatalogStats, Clade, Dinosaur } from "@/lib/types";
import CatalogApp from "@/components/CatalogApp";

export const dynamic = "force-dynamic";

async function loadInitialData(): Promise<{
  dinosaurs: Dinosaur[];
  clades: Clade[];
  stats: CatalogStats;
}> {
  const [dinosRes, cladesRes, statsRes] = await Promise.all([
    query(`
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
      ORDER BY d.featured DESC, d.is_dinosaur DESC, c.sort_order ASC, d.id ASC
    `),
    query(`
      SELECT c.*, COUNT(d.id)::int AS specimen_count
      FROM clades c
      LEFT JOIN dinosaurs d ON d.clade_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `),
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
    clades: cladesRes.rows as unknown as Clade[],
    stats: statsRes.rows[0] as unknown as CatalogStats,
  };
}

export default async function HomePage() {
  const { dinosaurs, clades, stats } = await loadInitialData();

  return (
    <CatalogApp
      initialDinosaurs={dinosaurs}
      initialClades={clades}
      initialStats={stats}
    />
  );
}
