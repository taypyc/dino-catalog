# DinoAtlas — Interactive Dinosaur Catalog (Next.js + PostgreSQL + Node.js)

An interactive paleontology catalog covering all **18 major evolutionary dinosaur clades** (plus 3 commonly confused non-dinosaur prehistoric reptiles/synapsids), built with **Next.js 15 (App Router)**, **Node.js**, and **PostgreSQL 16**.

## Features
- **PostgreSQL 16 Relational Backend**: Normalized `clades`, `dinosaurs`, and `specimen_notes` tables queried through a Node.js `pg` connection pool.
- **Live Server-Side Filtering & Search**: Search across English, Ukrainian, Latin scientific names, and 70+ notable genera (`ILIKE` + `TEXT[]`), filter by Order (`Saurischia` / `Ornithischia` / `Non-Dinosaur`), Geological Period, Diet, and Evolutionary Clade, and sort by Length, Weight, Popularity, or Name.
- **Interactive Evolutionary Clade Tree**: Browse all 18 clades grouped taxonomically and click any branch to filter the database.
- **Specimen Detail Modal**: Toggle between scientific paleoart reconstructions and real museum fossil skeletons, compare length visually against a human and a city bus, and read/post persistent **PostgreSQL Field Notes**.
- **Side-by-Side Comparison**: Pick any 2 specimens to compare body length, height, and mass with visual bar gauges.
- **Add New Specimens**: Insert new species directly into PostgreSQL via `POST /api/dinosaurs`.
- **Bilingual UI**: 1-click switch between **English** and **Ukrainian (Українська)**.

## Stack
- **Frontend**: Next.js 15, React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js Route Handlers (`src/app/api/**`) with `pg`
- **Database**: PostgreSQL 16 (`db/schema.sql`, `db/seed.mjs`)

## Local Setup
```bash
# Option A: Start PostgreSQL with Docker Compose
docker compose up -d

# Install dependencies & seed PostgreSQL
npm install
npm run db:setup

# Run development or production server
npm run dev
```

Configure `DATABASE_URL` in `.env.local` (defaults to `postgresql://dino_user:dino_pass@127.0.0.1:5432/dinocatalog`).
