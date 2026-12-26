"use client";

import { useState } from "react";
import { X, PlusCircle } from "lucide-react";
import type { Clade } from "@/lib/types";

interface Props {
  clades: Clade[];
  lang: "uk" | "en";
  onClose: () => void;
  onCreated: () => Promise<void>;
}

const PRESET_IMAGES = [
  { label: "Allosaurus (Theropod)", url: "/images/allosaurus.png" },
  { label: "Tyrannosaurus", url: "/images/tyrannosaurus.jpg" },
  { label: "Velociraptor (Feathered)", url: "/images/velociraptor.png" },
  { label: "Brachiosaurus (Sauropod)", url: "/images/brachiosaurus.jpg" },
  { label: "Stegosaurus (Plated)", url: "/images/stegosaurus.png" },
  { label: "Ankylosaurus (Armored)", url: "/images/ankylosaurus.png" },
  { label: "Triceratops (Horned)", url: "/images/triceratops.jpg" },
  { label: "Parasaurolophus (Hadrosaur)", url: "/images/parasaurolophus.png" },
];

export default function AddSpecimenModal({ clades, lang, onClose, onCreated }: Props) {
  const [nameEn, setNameEn] = useState("");
  const [nameUk, setNameUk] = useState("");
  const [scientificName, setScientificName] = useState("");
  const [cladeSlug, setCladeSlug] = useState(clades[0]?.slug || "tyrannosauroidea");
  const [period, setPeriod] = useState("Cretaceous");
  const [eraMya, setEraMya] = useState("75–68 MYA");
  const [diet, setDiet] = useState("Carnivore");
  const [lengthM, setLengthM] = useState("8.5");
  const [heightM, setHeightM] = useState("3.0");
  const [weightKg, setWeightKg] = useState("2500");
  const [regionEn, setRegionEn] = useState("Mongolia");
  const [summaryEn, setSummaryEn] = useState("");
  const [keyFeatureEn, setKeyFeatureEn] = useState("");
  const [imageUrl, setImageUrl] = useState(PRESET_IMAGES[0].url);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/dinosaurs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name_en: nameEn,
          name_uk: nameUk || nameEn,
          scientific_name: scientificName || nameEn,
          clade_slug: cladeSlug,
          period,
          era_mya: eraMya,
          diet,
          length_m: Number(lengthM),
          height_m: Number(heightM),
          weight_kg: Number(weightKg),
          region_en: regionEn,
          region_uk: regionEn,
          summary_en: summaryEn,
          summary_uk: summaryEn,
          key_feature_en: keyFeatureEn || "Distinctive fossil record",
          key_feature_uk: keyFeatureEn || "Унікальна викопна знахідка",
          image_url: imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create specimen");
      } else {
        await onCreated();
        onClose();
      }
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-200/15 bg-[#121720] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-100">
              {lang === "uk" ? "Додати новий вид у PostgreSQL" : "Add Specimen to PostgreSQL"}
            </h2>
            <p className="text-xs text-stone-400">
              {lang === "uk"
                ? "Запис зберігається напряму в таблицю dinosaurs"
                : "Inserts a persistent record into the dinosaurs table"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-stone-200 hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Назва (EN) *" : "Common Name (EN) *"}
              </label>
              <input
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Giganotosaurus"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-stone-100 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Назва (UK)" : "Ukrainian Name (optional)"}
              </label>
              <input
                value={nameUk}
                onChange={(e) => setNameUk(e.target.value)}
                placeholder="напр. Гіганотозавр"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-stone-100 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Наукова назва (латина)" : "Scientific Name"}
              </label>
              <input
                value={scientificName}
                onChange={(e) => setScientificName(e.target.value)}
                placeholder="Giganotosaurus carolinii"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-stone-100 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Еволюційна група (клада)" : "Evolutionary Clade"}
              </label>
              <select
                value={cladeSlug}
                onChange={(e) => setCladeSlug(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0d1118] px-3 py-2 text-stone-100 focus:border-amber-400/60 focus:outline-none"
              >
                {clades.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {lang === "uk" ? c.name_uk : c.name_en} ({c.dino_order})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Період" : "Period"}
              </label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0d1118] px-2.5 py-2 text-stone-100"
              >
                <option value="Triassic">Triassic</option>
                <option value="Jurassic">Jurassic</option>
                <option value="Cretaceous">Cretaceous</option>
                <option value="Permian">Permian</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Харчування" : "Diet"}
              </label>
              <select
                value={diet}
                onChange={(e) => setDiet(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0d1118] px-2.5 py-2 text-stone-100"
              >
                <option value="Carnivore">Carnivore</option>
                <option value="Herbivore">Herbivore</option>
                <option value="Omnivore">Omnivore</option>
                <option value="Piscivore">Piscivore</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Довжина (м) *" : "Length (m) *"}
              </label>
              <input
                type="number"
                step="0.1"
                min="0.2"
                required
                value={lengthM}
                onChange={(e) => setLengthM(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-2 text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Маса (кг)" : "Weight (kg)"}
              </label>
              <input
                type="number"
                min="1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-2 text-stone-100"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Висота (м)" : "Height (m)"}
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={heightM}
                onChange={(e) => setHeightM(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Часові межі" : "Era (MYA)"}
              </label>
              <input
                value={eraMya}
                onChange={(e) => setEraMya(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Регіон" : "Region"}
              </label>
              <input
                value={regionEn}
                onChange={(e) => setRegionEn(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-stone-100"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Ключова ознака" : "Key Adaptation"}
              </label>
              <input
                value={keyFeatureEn}
                onChange={(e) => setKeyFeatureEn(e.target.value)}
                placeholder="e.g. Giant serrated teeth"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-stone-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                {lang === "uk" ? "Ілюстрація з архіву" : "Archive Illustration"}
              </label>
              <select
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0d1118] px-3 py-2 text-stone-100"
              >
                {PRESET_IMAGES.map((img) => (
                  <option key={img.url} value={img.url}>
                    {img.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-stone-400">
              {lang === "uk" ? "Опис виду *" : "Description *"}
            </label>
            <textarea
              required
              rows={3}
              value={summaryEn}
              onChange={(e) => setSummaryEn(e.target.value)}
              placeholder={
                lang === "uk"
                  ? "Короткий науковий опис динозавра..."
                  : "Brief paleontological summary..."
              }
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-stone-100 focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-stone-300 hover:bg-white/5"
            >
              {lang === "uk" ? "Скасувати" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2 text-sm font-semibold text-stone-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" />
              {saving
                ? lang === "uk"
                  ? "Збереження..."
                  : "Saving..."
                : lang === "uk"
                  ? "Зберегти в PostgreSQL"
                  : "Save to PostgreSQL"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
