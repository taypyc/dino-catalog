"use client";

import { GitBranch, ArrowRight } from "lucide-react";
import type { Clade } from "@/lib/types";

interface Props {
  clades: Clade[];
  lang: "uk" | "en";
  onSelectClade: (cladeSlug: string) => void;
}

export default function CladeTreeView({ clades, lang, onSelectClade }: Props) {
  const saurischiaGroups = ["Theropoda", "Sauropodomorpha"];
  const ornithischiaGroups = ["Thyreophora", "Ornithopoda", "Marginocephalia"];
  const nonDinos = clades.filter((c) => c.dino_order === "Non-Dinosaur");

  const renderGroupBranch = (parentEn: string, accentClass: string) => {
    const items = clades.filter((c) => c.parent_group_en === parentEn);
    if (items.length === 0) return null;
    const parentLabel =
      lang === "uk" ? items[0].parent_group_uk : items[0].parent_group_en;

    return (
      <div
        key={parentEn}
        className="rounded-2xl border border-white/10 bg-[#121720]/80 p-5"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${accentClass}`} />
            <h4 className="font-display text-lg font-semibold text-stone-100">
              {parentLabel}
            </h4>
          </div>
          <span className="font-mono-tech text-xs text-stone-400">
            {items.length} {lang === "uk" ? "груп" : "clades"}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((clade) => (
            <button
              key={clade.slug}
              onClick={() => onSelectClade(clade.slug)}
              className="group flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.02] p-4 text-left transition hover:border-amber-400/50 hover:bg-amber-500/[0.06]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-stone-100 group-hover:text-amber-200">
                    {lang === "uk" ? clade.name_uk : clade.name_en}
                  </span>
                  <ArrowRight className="h-4 w-4 text-stone-500 transition group-hover:translate-x-0.5 group-hover:text-amber-400" />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-400">
                  {lang === "uk" ? clade.description_uk : clade.description_en}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5 font-mono-tech text-[11px] text-stone-400">
                <span>{clade.era_span}</span>
                <span className="text-amber-300/90">
                  {clade.specimen_count ?? 0}{" "}
                  {lang === "uk"
                    ? "екз."
                    : (clade.specimen_count ?? 0) === 1
                      ? "specimen"
                      : "specimens"}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.05] p-5">
        <div className="flex items-center gap-2 text-amber-300">
          <GitBranch className="h-5 w-5" />
          <h2 className="font-display text-xl font-semibold">
            {lang === "uk"
              ? "Інтерактивне еволюційне дерево Dinosauria"
              : "Interactive Dinosauria Evolutionary Tree"}
          </h2>
        </div>
        <p className="mt-1 text-sm text-stone-300">
          {lang === "uk"
            ? "Оберіть будь-яку з 18 еволюційних клад, щоб відфільтрувати каталог PostgreSQL за цією групою."
            : "Click any of the 18 evolutionary clades below to filter the live PostgreSQL catalog."}
        </p>
      </div>

      {/* Saurischia */}
      <section className="space-y-4">
        <div className="flex items-baseline gap-3">
          <h3 className="font-display text-2xl font-semibold text-amber-300">
            {lang === "uk" ? "1. Ящеротазові (Saurischia)" : "1. Saurischia (Lizard-Hipped)"}
          </h3>
          <span className="text-xs text-stone-400">
            {lang === "uk"
              ? "Тероподи (хижаки та птахи) + Завроподоморфи (довгошиї гіганти)"
              : "Theropods (predators & birds) + Sauropodomorphs (long-necked giants)"}
          </span>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          {saurischiaGroups.map((g, i) =>
            renderGroupBranch(g, i === 0 ? "bg-rose-400" : "bg-amber-400")
          )}
        </div>
      </section>

      {/* Ornithischia */}
      <section className="space-y-4">
        <div className="flex items-baseline gap-3">
          <h3 className="font-display text-2xl font-semibold text-emerald-300">
            {lang === "uk" ? "2. Птахотазові (Ornithischia)" : "2. Ornithischia (Bird-Hipped)"}
          </h3>
          <span className="text-xs text-stone-400">
            {lang === "uk"
              ? "Панцирні, качкодзьобі, рогаті та товстоголові травоїдні"
              : "Armored, duck-billed, horned, and dome-headed herbivores"}
          </span>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {ornithischiaGroups.map((g, i) =>
            renderGroupBranch(
              g,
              i === 0 ? "bg-emerald-400" : i === 1 ? "bg-sky-400" : "bg-violet-400"
            )
          )}
        </div>
      </section>

      {/* Non-Dinosaurs */}
      {nonDinos.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-xl font-semibold text-stone-300">
            {lang === "uk"
              ? "Поширені помилки: хто НЕ є динозаврами"
              : "Common Misconceptions: Not Dinosaurs"}
          </h3>
          <div className="grid gap-4 sm:grid-cols-1">
            {nonDinos.map((c) => (
              <button
                key={c.slug}
                onClick={() => onSelectClade(c.slug)}
                className="group flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/[0.04] p-4 text-left transition hover:border-amber-400/50"
              >
                <div>
                  <div className="font-semibold text-amber-200">
                    {lang === "uk" ? c.name_uk : c.name_en}
                  </div>
                  <p className="mt-1 text-xs text-stone-400">
                    {lang === "uk" ? c.description_uk : c.description_en}
                  </p>
                </div>
                <ArrowRight className="h-5 w-5 text-amber-400 transition group-hover:translate-x-1" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
