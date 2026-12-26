"use client";

import { X, Scale, Ruler, ArrowUpDown } from "lucide-react";
import type { Dinosaur } from "@/lib/types";

interface Props {
  specimens: [Dinosaur, Dinosaur];
  lang: "uk" | "en";
  onClose: () => void;
}

export default function CompareModal({ specimens, lang, onClose }: Props) {
  const [a, b] = specimens;
  const maxLen = Math.max(a.length_m, b.length_m, 1);
  const maxHeight = Math.max(a.height_m, b.height_m, 1);
  const maxWeight = Math.max(a.weight_kg, b.weight_kg, 1);

  const fmtWeight = (kg: number) =>
    kg >= 1000 ? `${(kg / 1000).toFixed(1)} t` : `${kg} kg`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-amber-200/15 bg-[#121720] p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-100">
              {lang === "uk" ? "Порівняння екземплярів" : "Side-by-Side Comparison"}
            </h2>
            <p className="text-xs text-stone-400">
              {lang === "uk"
                ? "Дані з бази PostgreSQL у реальному часі"
                : "Live metrics queried from PostgreSQL"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-stone-200 hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[a, b].map((d, idx) => (
            <div
              key={d.slug}
              className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
            >
              <div className="specimen-stage flex h-44 items-center justify-center p-4">
                <img
                  src={d.image_url}
                  alt={d.name_en}
                  className="max-h-36 w-auto object-contain"
                />
              </div>
              <div className="p-4">
                <div className="text-xs font-mono-tech text-amber-400">
                  {idx === 0 ? "A" : "B"} · {d.period} ({d.era_mya})
                </div>
                <h3 className="font-display text-xl font-semibold text-stone-100">
                  {lang === "uk" ? d.name_uk : d.name_en}
                </h3>
                <p className="text-xs italic text-stone-400">{d.scientific_name}</p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded bg-white/10 px-2 py-0.5 text-stone-200">
                    {d.dino_order}
                  </span>
                  <span className="rounded bg-white/10 px-2 py-0.5 text-stone-200">
                    {d.diet}
                  </span>
                </div>
                <p className="mt-3 text-xs text-stone-300">
                  {lang === "uk" ? d.key_feature_uk : d.key_feature_en}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Comparison Bars */}
        <div className="mt-6 space-y-5 rounded-xl border border-white/10 bg-black/25 p-5">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-400">
              <Ruler className="h-3.5 w-3.5 text-amber-400" />
              {lang === "uk" ? "Довжина тіла" : "Body Length"}
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="w-32 truncate text-stone-300">
                  {lang === "uk" ? a.name_uk : a.name_en}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${Math.max(5, (a.length_m / maxLen) * 100)}%` }}
                  />
                </div>
                <span className="w-16 text-right font-mono-tech text-amber-300">
                  {a.length_m} m
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-32 truncate text-stone-300">
                  {lang === "uk" ? b.name_uk : b.name_en}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-emerald-400"
                    style={{ width: `${Math.max(5, (b.length_m / maxLen) * 100)}%` }}
                  />
                </div>
                <span className="w-16 text-right font-mono-tech text-emerald-300">
                  {b.length_m} m
                </span>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-400">
              <ArrowUpDown className="h-3.5 w-3.5 text-amber-400" />
              {lang === "uk" ? "Висота" : "Height"}
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="w-32 truncate text-stone-300">
                  {lang === "uk" ? a.name_uk : a.name_en}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${Math.max(5, (a.height_m / maxHeight) * 100)}%` }}
                  />
                </div>
                <span className="w-16 text-right font-mono-tech text-amber-300">
                  {a.height_m} m
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-32 truncate text-stone-300">
                  {lang === "uk" ? b.name_uk : b.name_en}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-emerald-400"
                    style={{ width: `${Math.max(5, (b.height_m / maxHeight) * 100)}%` }}
                  />
                </div>
                <span className="w-16 text-right font-mono-tech text-emerald-300">
                  {b.height_m} m
                </span>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-400">
              <Scale className="h-3.5 w-3.5 text-amber-400" />
              {lang === "uk" ? "Орієнтовна маса" : "Estimated Mass"}
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="w-32 truncate text-stone-300">
                  {lang === "uk" ? a.name_uk : a.name_en}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${Math.max(4, (a.weight_kg / maxWeight) * 100)}%` }}
                  />
                </div>
                <span className="w-16 text-right font-mono-tech text-amber-300">
                  {fmtWeight(a.weight_kg)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-32 truncate text-stone-300">
                  {lang === "uk" ? b.name_uk : b.name_en}
                </span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-emerald-400"
                    style={{ width: `${Math.max(4, (b.weight_kg / maxWeight) * 100)}%` }}
                  />
                </div>
                <span className="w-16 text-right font-mono-tech text-emerald-300">
                  {fmtWeight(b.weight_kg)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
