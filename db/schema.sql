-- DinoCatalog Relational Schema (PostgreSQL 16)

CREATE TABLE IF NOT EXISTS clades (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_uk TEXT NOT NULL,
  dino_order TEXT NOT NULL CHECK (dino_order IN ('Saurischia', 'Ornithischia', 'Non-Dinosaur')),
  parent_group_en TEXT NOT NULL,
  parent_group_uk TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_uk TEXT NOT NULL,
  era_span TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS dinosaurs (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_uk TEXT NOT NULL,
  scientific_name TEXT NOT NULL,
  clade_id INTEGER NOT NULL REFERENCES clades(id) ON DELETE CASCADE,
  dino_order TEXT NOT NULL CHECK (dino_order IN ('Saurischia', 'Ornithischia', 'Non-Dinosaur')),
  is_dinosaur BOOLEAN NOT NULL DEFAULT TRUE,
  period TEXT NOT NULL CHECK (period IN ('Permian', 'Triassic', 'Jurassic', 'Cretaceous')),
  era_mya TEXT NOT NULL,
  diet TEXT NOT NULL CHECK (diet IN ('Carnivore', 'Herbivore', 'Omnivore', 'Piscivore')),
  length_m NUMERIC(5,2) NOT NULL,
  height_m NUMERIC(5,2) NOT NULL,
  weight_kg INTEGER NOT NULL,
  region_en TEXT NOT NULL,
  region_uk TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  summary_uk TEXT NOT NULL,
  key_feature_en TEXT NOT NULL,
  key_feature_uk TEXT NOT NULL,
  notable_genera TEXT[] NOT NULL DEFAULT '{}',
  image_url TEXT NOT NULL,
  skeleton_image_url TEXT,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  likes_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS specimen_notes (
  id SERIAL PRIMARY KEY,
  dinosaur_id INTEGER NOT NULL REFERENCES dinosaurs(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  note_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dinosaurs_order ON dinosaurs(dino_order);
CREATE INDEX IF NOT EXISTS idx_dinosaurs_period ON dinosaurs(period);
CREATE INDEX IF NOT EXISTS idx_dinosaurs_diet ON dinosaurs(diet);
CREATE INDEX IF NOT EXISTS idx_dinosaurs_clade ON dinosaurs(clade_id);
CREATE INDEX IF NOT EXISTS idx_specimen_notes_dino ON specimen_notes(dinosaur_id);
