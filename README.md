# DinoAtlas — Interactive Dinosaur Catalog (Next.js + PostgreSQL + Node.js)

An interactive paleontology catalog covering all **18 major evolutionary dinosaur clades** (plus 3 commonly confused non-dinosaur prehistoric reptiles/synapsids), built with **Next.js 15 (App Router)**, **Node.js**, and **PostgreSQL 16** — ready for both **Vercel** and local development.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftaypyc%2Fdino-catalog)

## Features
- **PostgreSQL Relational Backend + Zero-CLI Auto-Seeding**: Normalized `clades`, `dinosaurs`, and `specimen_notes` tables queried through a serverless-safe Node.js `pg` pool (`src/lib/db.ts`). On a fresh cloud database (Neon, Supabase, Vercel Postgres), schema creation and seeding run automatically on the first request with a PostgreSQL advisory lock.
- **Zero-Crash Vercel Preview Fallback**: Even if deployed to Vercel before attaching a PostgreSQL add-on, the app gracefully runs in built-in demo mode instead of crashing, and automatically switches to full PostgreSQL persistence as soon as `POSTGRES_URL` or `DATABASE_URL` is configured.
- **Live Server-Side Filtering & Search**: Search across English, Ukrainian, Latin scientific names, and 70+ notable genera (`ILIKE` + `TEXT[]`), filter by Order (`Saurischia` / `Ornithischia` / `Non-Dinosaur`), Geological Period, Diet, and Evolutionary Clade, and sort by Length, Weight, Popularity, or Name.
- **Interactive Evolutionary Clade Tree**: Browse all 18 clades grouped taxonomically and click any branch to filter the database.
- **Specimen Detail Modal**: Toggle between scientific paleoart reconstructions and real museum fossil skeletons, compare length visually against a human and a city bus, and read/post persistent **PostgreSQL Field Notes**.
- **Side-by-Side Comparison & Add Specimen**: Compare any 2 specimens with relative gauges, or insert new species directly into PostgreSQL via `POST /api/dinosaurs`.
- **Bilingual UI**: 1-click switch between **English** and **Ukrainian (Українська)**.

## Stack
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js Route Handlers (`src/app/api/**`) with `pg`
- **Database**: PostgreSQL 16 (`db/schema.sql`, `db/seed.mjs`, plus automatic serverless bootstrap in `src/lib/db.ts`)

## Deploy on Vercel
1. Import **`taypyc/dino-catalog`** in [Vercel](https://vercel.com/new) (or click the **Deploy with Vercel** button above).
2. *(Recommended for full persistence)* In your Vercel project, go to **Storage → Create Database** and connect **Neon Postgres** or **Supabase** (Vercel automatically injects `POSTGRES_URL` / `DATABASE_URL`).
3. Deploy! On the first request, DinoAtlas automatically detects TLS/SSL, creates all PostgreSQL tables, and seeds all 19 clades, 21 specimens, and initial field notes — no manual CLI commands required.
4. Check `/api/health` to confirm `storageMode: "postgresql"` (or `"demo"` if no database env var is attached yet).

## Local Setup
```bash
# Option A: Start PostgreSQL with Docker Compose
docker compose up -d

# Copy environment template
cp .env.example .env.local

# Install dependencies & seed PostgreSQL
npm install
npm run db:setup

# Run development server
npm run dev
```
