import { Pool } from "pg";
import {
  SCHEMA_SQL,
  SEED_CLADES,
  SEED_DINOSAURS,
  SEED_NOTES,
} from "./catalog-data";

declare global {
  // eslint-disable-next-line no-var
  var __dinoPgPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __dinoDbInitPromise: Promise<void> | undefined;
}

export function resolveDatabaseUrl(): string | null {
  const configured =
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    "";

  if (configured.trim()) {
    return configured.trim();
  }

  // On Vercel without an attached Postgres database, return null so the app
  // gracefully serves the built-in catalog instead of failing on 127.0.0.1.
  if (process.env.VERCEL === "1" || process.env.DINO_DEMO_MODE === "1") {
    return null;
  }

  return "postgresql://dino_user:dino_pass@127.0.0.1:5432/dinocatalog";
}

function shouldUseSsl(connectionString: string): boolean {
  if (process.env.PGSSLMODE === "disable") return false;
  if (connectionString.includes("sslmode=disable")) return false;
  if (connectionString.includes("sslmode=require")) return true;
  const isLocal =
    connectionString.includes("127.0.0.1") ||
    connectionString.includes("localhost");
  return !isLocal;
}

export function hasDatabaseConfigured(): boolean {
  return resolveDatabaseUrl() !== null;
}

export function getPool(): Pool | null {
  const connectionString = resolveDatabaseUrl();
  if (!connectionString) return null;

  if (!globalThis.__dinoPgPool) {
    const useSsl = shouldUseSsl(connectionString);
    globalThis.__dinoPgPool = new Pool({
      connectionString,
      max: process.env.VERCEL === "1" ? 4 : 10,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 8000,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });
  }

  return globalThis.__dinoPgPool;
}

/**
 * Idempotently initializes the PostgreSQL schema and seeds initial catalog data
 * if the connected database is empty (essential for zero-CLI Vercel deploys).
 */
export async function ensureDatabaseReady(): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;

  if (!globalThis.__dinoDbInitPromise) {
    globalThis.__dinoDbInitPromise = (async () => {
      const client = await pool.connect();
      try {
        // Quick check: if tables exist and already have data, skip full seed
        const check = await client.query<{ exists: boolean }>(`
          SELECT EXISTS (
            SELECT 1 FROM information_schema.tables
            WHERE table_schema = 'public' AND table_name = 'dinosaurs'
          ) AS exists
        `);

        if (check.rows[0]?.exists) {
          const cnt = await client.query<{ cnt: number }>(
            "SELECT COUNT(*)::int AS cnt FROM dinosaurs"
          );
          if ((cnt.rows[0]?.cnt ?? 0) > 0) {
            return;
          }
        }

        // Advisory lock prevents concurrent serverless cold starts from racing
        await client.query("SELECT pg_advisory_lock(8466882)");
        try {
          await client.query("BEGIN");
          await client.query(SCHEMA_SQL);

          const cladeIdBySlug = new Map<string, number>();
          for (const c of SEED_CLADES) {
            const res = await client.query<{ id: number }>(
              `INSERT INTO clades (
                slug, name_en, name_uk, dino_order,
                parent_group_en, parent_group_uk,
                description_en, description_uk, era_span, sort_order
              ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
              ON CONFLICT (slug) DO UPDATE SET
                name_en = EXCLUDED.name_en,
                name_uk = EXCLUDED.name_uk
              RETURNING id`,
              [
                c.slug,
                c.name_en,
                c.name_uk,
                c.dino_order,
                c.parent_group_en,
                c.parent_group_uk,
                c.description_en,
                c.description_uk,
                c.era_span,
                c.sort_order,
              ]
            );
            cladeIdBySlug.set(c.slug, res.rows[0].id);
          }

          const dinoIdBySlug = new Map<string, number>();
          for (const d of SEED_DINOSAURS) {
            const cladeId = cladeIdBySlug.get(d.clade_slug);
            const res = await client.query<{ id: number }>(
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
                $21,$22,$23,$24
              )
              ON CONFLICT (slug) DO UPDATE SET
                name_en = EXCLUDED.name_en
              RETURNING id`,
              [
                d.slug,
                d.name_en,
                d.name_uk,
                d.scientific_name,
                cladeId,
                d.dino_order,
                d.is_dinosaur,
                d.period,
                d.era_mya,
                d.diet,
                d.length_m,
                d.height_m,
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
              ]
            );
            dinoIdBySlug.set(d.slug, res.rows[0].id);
          }

          const notesCount = await client.query<{ cnt: number }>(
            "SELECT COUNT(*)::int AS cnt FROM specimen_notes"
          );
          if ((notesCount.rows[0]?.cnt ?? 0) === 0) {
            for (const n of SEED_NOTES) {
              const dinoId = dinoIdBySlug.get(n.slug);
              if (dinoId) {
                await client.query(
                  "INSERT INTO specimen_notes (dinosaur_id, author_name, note_text) VALUES ($1, $2, $3)",
                  [dinoId, n.author_name, n.note_text]
                );
              }
            }
          }

          await client.query("COMMIT");
        } catch (err) {
          await client.query("ROLLBACK");
          throw err;
        } finally {
          await client.query("SELECT pg_advisory_unlock(8466882)");
        }
      } finally {
        client.release();
      }
    })().catch((err) => {
      globalThis.__dinoDbInitPromise = undefined;
      throw err;
    });
  }

  await globalThis.__dinoDbInitPromise;
  return true;
}

export async function query<T extends Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<{ rows: T[]; rowCount: number | null }> {
  const pool = getPool();
  if (!pool) {
    throw new Error("No PostgreSQL connection URL configured");
  }
  const result = await pool.query<T>(text, params);
  return { rows: result.rows, rowCount: result.rowCount };
}
