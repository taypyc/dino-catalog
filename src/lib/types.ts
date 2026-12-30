export type DinoOrder = "Saurischia" | "Ornithischia" | "Non-Dinosaur";
export type GeologicalPeriod = "Permian" | "Triassic" | "Jurassic" | "Cretaceous";
export type DietType = "Carnivore" | "Herbivore" | "Omnivore" | "Piscivore";
export type StorageMode = "postgresql" | "demo";

export interface Clade {
  id: number;
  slug: string;
  name_en: string;
  name_uk: string;
  dino_order: DinoOrder;
  parent_group_en: string;
  parent_group_uk: string;
  description_en: string;
  description_uk: string;
  era_span: string;
  sort_order: number;
  specimen_count?: number;
}

export interface Dinosaur {
  id: number;
  slug: string;
  name_en: string;
  name_uk: string;
  scientific_name: string;
  clade_id: number;
  clade_slug: string;
  clade_name_en: string;
  clade_name_uk: string;
  parent_group_en: string;
  parent_group_uk: string;
  dino_order: DinoOrder;
  is_dinosaur: boolean;
  period: GeologicalPeriod;
  era_mya: string;
  diet: DietType;
  length_m: number;
  height_m: number;
  weight_kg: number;
  region_en: string;
  region_uk: string;
  summary_en: string;
  summary_uk: string;
  key_feature_en: string;
  key_feature_uk: string;
  notable_genera: string[];
  image_url: string;
  skeleton_image_url: string | null;
  featured: boolean;
  likes_count: number;
  notes_count?: number;
  created_at: string;
}

export interface SpecimenNote {
  id: number;
  dinosaur_id: number;
  author_name: string;
  note_text: string;
  created_at: string;
}

export interface CatalogStats {
  total_specimens: number;
  true_dinosaurs: number;
  non_dinosaurs: number;
  total_clades: number;
  max_length_m: number;
  total_likes: number;
}
