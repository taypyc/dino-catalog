"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Database,
  Heart,
  SlidersHorizontal,
  GitBranch,
  LayoutGrid,
  Plus,
  Scale,
  Bone,
  AlertTriangle,
  RotateCcw,
  Check,
  MessageSquare,
} from "lucide-react";
import type { CatalogStats, Clade, Dinosaur, StorageMode } from "@/lib/types";
import SpecimenModal from "./SpecimenModal";
import CompareModal from "./CompareModal";
import AddSpecimenModal from "./AddSpecimenModal";
import CladeTreeView from "./CladeTreeView";

interface Props {
  initialDinosaurs: Dinosaur[];
  initialClades: Clade[];
  initialStats: CatalogStats;
  storageMode?: StorageMode;
}

const PERIOD_LABELS: Record<string, { uk: string; en: string }> = {
  Triassic: { uk: "Тріас", en: "Triassic" },
  Jurassic: { uk: "Юра", en: "Jurassic" },
  Cretaceous: { uk: "Крейда", en: "Cretaceous" },
  Permian: { uk: "Перм", en: "Permian" },
};

const DIET_LABELS: Record<string, { uk: string; en: string; color: string }> = {
  Carnivore: {
    uk: "Хижак",
    en: "Carnivore",
    color: "text-rose-300 bg-rose-500/15 border-rose-400/25",
  },
  Herbivore: {
    uk: "Травоїдний",
    en: "Herbivore",
    color: "text-emerald-300 bg-emerald-500/15 border-emerald-400/25",
  },
  Omnivore: {
    uk: "Всеїдний",
    en: "Omnivore",
    color: "text-amber-300 bg-amber-500/15 border-amber-400/25",
  },
  Piscivore: {
    uk: "Рибоїдний",
    en: "Piscivore",
    color: "text-sky-300 bg-sky-500/15 border-sky-400/25",
  },
};

export default function CatalogApp({
  initialDinosaurs,
  initialClades,
  initialStats,
  storageMode = "postgresql",
}: Props) {
  const [lang, setLang] = useState<"uk" | "en">("en");
  const [viewMode, setViewMode] = useState<"grid" | "tree">("grid");

  const [dinosaurs, setDinosaurs] = useState<Dinosaur[]>(initialDinosaurs);
  const [clades, setClades] = useState<Clade[]>(initialClades);
  const [stats, setStats] = useState<CatalogStats>(initialStats);
  const [loading, setLoading] = useState(false);

  // Filter states backed by live PostgreSQL queries
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [order, setOrder] = useState("");
  const [period, setPeriod] = useState("");
  const [diet, setDiet] = useState("");
  const [clade, setClade] = useState("");
  const [sort, setSort] = useState("featured");

  // Interactive modals & comparison
  const [activeSpecimen, setActiveSpecimen] = useState<Dinosaur | null>(null);
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchInput.trim()), 200);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (debouncedQuery) params.set("q", debouncedQuery);
      if (order) params.set("order", order);
      if (period) params.set("period", period);
      if (diet) params.set("diet", diet);
      if (clade) params.set("clade", clade);
      if (sort) params.set("sort", sort);

      const res = await fetch(`/api/dinosaurs?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setDinosaurs(data.dinosaurs);
        if (data.stats) setStats(data.stats);
      }
    } catch (e) {
      console.error("Failed to fetch catalog:", e);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, order, period, diet, clade, sort]);

  const fetchClades = useCallback(async () => {
    try {
      const res = await fetch("/api/clades");
      const data = await res.json();
      if (res.ok && Array.isArray(data.clades)) {
        setClades(data.clades);
      }
    } catch {}
  }, []);

  // Re-query PostgreSQL whenever filters change (avoid duplicate fetch on initial SSR mount)
  const hasFilters = Boolean(
    debouncedQuery || order || period || diet || clade || sort !== "featured"
  );
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    if (!hasInteracted && !hasFilters) return;
    setHasInteracted(true);
    fetchCatalog();
  }, [fetchCatalog, hasFilters, hasInteracted]);

  async function handleLike(slug: string, e?: React.MouseEvent) {
    if (e) e.stopPropagation();
    try {
      const res = await fetch(`/api/dinosaurs/${encodeURIComponent(slug)}/like`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && typeof data.likes_count === "number") {
        setDinosaurs((prev) =>
          prev.map((d) =>
            d.slug === slug ? { ...d, likes_count: data.likes_count } : d
          )
        );
        setActiveSpecimen((prev) =>
          prev && prev.slug === slug
            ? { ...prev, likes_count: data.likes_count }
            : prev
        );
        setStats((prev) => ({ ...prev, total_likes: prev.total_likes + 1 }));
      }
    } catch {}
  }

  function toggleCompare(slug: string, e: React.MouseEvent) {
    e.stopPropagation();
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 2) return [prev[1], slug];
      return [...prev, slug];
    });
  }

  const comparePair = useMemo(() => {
    if (compareSlugs.length !== 2) return null;
    const allKnown = [...dinosaurs, ...initialDinosaurs];
    const first = allKnown.find((d) => d.slug === compareSlugs[0]);
    const second = allKnown.find((d) => d.slug === compareSlugs[1]);
    return first && second ? ([first, second] as [Dinosaur, Dinosaur]) : null;
  }, [compareSlugs, dinosaurs, initialDinosaurs]);

  function resetFilters() {
    setSearchInput("");
    setDebouncedQuery("");
    setOrder("");
    setPeriod("");
    setDiet("");
    setClade("");
    setSort("featured");
  }

  function selectCladeFromTree(cladeSlug: string) {
    resetFilters();
    setClade(cladeSlug);
    setViewMode("grid");
  }

  return (
    <div className="min-h-screen pb-16">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0c1015]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/15 font-display text-xl font-bold text-amber-300">
              D
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-semibold tracking-tight text-stone-100">
                  DinoAtlas
                </span>
                <span
                  title={
                    storageMode === "postgresql"
                      ? "Connected to PostgreSQL"
                      : "Running in built-in demo mode. Connect POSTGRES_URL or DATABASE_URL on Vercel for full persistence."
                  }
                  className={`hidden items-center gap-1 rounded-full border px-2 py-0.5 font-mono-tech text-[11px] sm:inline-flex ${
                    storageMode === "postgresql"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/35 bg-amber-500/15 text-amber-200"
                  }`}
                >
                  <Database className="h-3 w-3" />
                  {storageMode === "postgresql"
                    ? `PostgreSQL · ${stats.total_specimens}`
                    : `Demo · ${stats.total_specimens}`}
                </span>
              </div>
              <p className="text-[11px] text-stone-400">
                {lang === "uk"
                  ? "Інтерактивний каталог динозаврів · Next.js + Node.js + PostgreSQL"
                  : "Interactive Paleontology Archive · Next.js + Node.js + PostgreSQL"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Switcher */}
            <div className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1 text-xs">
              <button
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition ${
                  viewMode === "grid"
                    ? "bg-amber-500 text-stone-950"
                    : "text-stone-300 hover:text-white"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                {lang === "uk" ? "Каталог" : "Catalog"}
              </button>
              <button
                onClick={() => setViewMode("tree")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition ${
                  viewMode === "tree"
                    ? "bg-amber-500 text-stone-950"
                    : "text-stone-300 hover:text-white"
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                {lang === "uk" ? "Дерево клад" : "Clade Tree"}
              </button>
            </div>

            {/* Compare Trigger */}
            <button
              onClick={() => comparePair && setShowCompare(true)}
              disabled={!comparePair}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                comparePair
                  ? "border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30"
                  : "border-white/10 bg-white/[0.02] text-stone-500 cursor-not-allowed"
              }`}
            >
              <Scale className="h-3.5 w-3.5" />
              {lang === "uk"
                ? `Порівняти (${compareSlugs.length}/2)`
                : `Compare (${compareSlugs.length}/2)`}
            </button>

            {/* Add Specimen */}
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-stone-950 transition hover:bg-amber-400"
            >
              <Plus className="h-3.5 w-3.5" />
              {lang === "uk" ? "Додати вид" : "Add Specimen"}
            </button>

            {/* Language Toggle */}
            <button
              onClick={() => setLang((prev) => (prev === "en" ? "uk" : "en"))}
              className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 font-mono-tech text-xs font-semibold text-stone-200 transition hover:border-amber-400/50"
            >
              {lang === "en" ? "UK" : "EN"}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        {/* Hero Banner + Live DB Stats */}
        <section className="mb-8 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 font-mono-tech text-xs text-amber-300">
              <span>MESOZOIC ARCHIVE · 235–66 MYA</span>
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-stone-100 sm:text-5xl">
              {lang === "uk"
                ? "Усі основні різновиди динозаврів"
                : "All Major Dinosaur Varieties"}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-400 sm:text-base">
              {lang === "uk"
                ? "Досліджуйте всі 18 еволюційних клад динозаврів (плюс 3 поширені помилки) із науковими реконструкціями, реальними музейними фото скелетів, масштабом відносно людини та нотатками у PostgreSQL."
                : "Explore all 18 major evolutionary dinosaur clades (plus 3 commonly confused non-dinosaurs) with vetted scientific reconstructions, museum skeleton photos, scale comparisons, and live PostgreSQL persistence."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#131922] p-3.5">
              <div className="font-mono-tech text-2xl font-bold text-amber-300">
                {stats.total_clades}
              </div>
              <div className="text-xs text-stone-400">
                {lang === "uk" ? "Еволюційних клад" : "Dinosaur Clades"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#131922] p-3.5">
              <div className="font-mono-tech text-2xl font-bold text-emerald-300">
                {stats.true_dinosaurs}
                <span className="text-xs font-normal text-stone-500">
                  {" "}
                  +{stats.non_dinosaurs}
                </span>
              </div>
              <div className="text-xs text-stone-400">
                {lang === "uk" ? "Екземплярів у БД" : "Specimens in DB"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#131922] p-3.5">
              <div className="font-mono-tech text-2xl font-bold text-sky-300">
                {stats.max_length_m} m
              </div>
              <div className="text-xs text-stone-400">
                {lang === "uk" ? "Макс. довжина" : "Max Length"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#131922] p-3.5">
              <div className="font-mono-tech text-2xl font-bold text-rose-300">
                {stats.total_likes}
              </div>
              <div className="text-xs text-stone-400">
                {lang === "uk" ? "Вподобань у БД" : "Total DB Likes"}
              </div>
            </div>
          </div>
        </section>

        {viewMode === "tree" ? (
          <CladeTreeView
            clades={clades}
            lang={lang}
            onSelectClade={selectCladeFromTree}
          />
        ) : (
          <>
            {/* Interactive PostgreSQL Filter Toolbar */}
            <section className="mb-7 space-y-4 rounded-2xl border border-white/10 bg-[#131922]/90 p-4 sm:p-5">
              <div className="grid gap-3 md:grid-cols-[1fr_240px_220px]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder={
                      lang === "uk"
                        ? "Пошук у PostgreSQL: T. rex, Спінозавр, Velociraptor, Patagotitan..."
                        : "Search PostgreSQL: Tyrannosaurus, Raptor, Patagotitan, Стегозавр..."
                    }
                    className="w-full rounded-xl border border-white/10 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none"
                  />
                </div>

                <select
                  value={clade}
                  onChange={(e) => setClade(e.target.value)}
                  className="rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2.5 text-sm text-stone-200 focus:border-amber-400/60 focus:outline-none"
                >
                  <option value="">
                    {lang === "uk" ? "Усі 18 клад (+3)" : "All 18 Clades (+3)"}
                  </option>
                  {clades.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {lang === "uk" ? c.name_uk : c.name_en} ({c.specimen_count ?? 0})
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 shrink-0 text-stone-400" />
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2.5 text-sm text-stone-200 focus:border-amber-400/60 focus:outline-none"
                  >
                    <option value="featured">
                      {lang === "uk" ? "Рекомендовані" : "Sort: Featured"}
                    </option>
                    <option value="length_desc">
                      {lang === "uk" ? "Найдовші" : "Longest First"}
                    </option>
                    <option value="weight_desc">
                      {lang === "uk" ? "Найважчі" : "Heaviest First"}
                    </option>
                    <option value="likes_desc">
                      {lang === "uk" ? "Популярні" : "Most Liked"}
                    </option>
                    <option value="name_asc">
                      {lang === "uk" ? "Алфавіт (A–Z)" : "Alphabetical (A–Z)"}
                    </option>
                  </select>
                </div>
              </div>

              {/* Filter Pill Strips */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-3.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Order Pills */}
                  {[
                    { key: "", uk: "Усі ряди", en: "All Orders" },
                    { key: "Saurischia", uk: "Ящеротазові", en: "Saurischia" },
                    { key: "Ornithischia", uk: "Птахотазові", en: "Ornithischia" },
                    { key: "Non-Dinosaur", uk: "Не динозаври", en: "Not Dinosaurs" },
                  ].map((o) => (
                    <button
                      key={o.key || "all"}
                      onClick={() => setOrder(o.key)}
                      className={`rounded-lg border px-2.5 py-1.5 font-medium transition ${
                        order === o.key
                          ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                          : "border-white/10 bg-white/[0.02] text-stone-400 hover:text-stone-200"
                      }`}
                    >
                      {lang === "uk" ? o.uk : o.en}
                    </button>
                  ))}

                  <span className="mx-1 hidden h-4 w-px bg-white/10 sm:inline-block" />

                  {/* Period Pills */}
                  {["Triassic", "Jurassic", "Cretaceous"].map((p) => (
                    <button
                      key={p}
                      onClick={() => setPeriod((prev) => (prev === p ? "" : p))}
                      className={`rounded-lg border px-2.5 py-1.5 font-medium transition ${
                        period === p
                          ? "border-sky-400/60 bg-sky-500/20 text-sky-200"
                          : "border-white/10 bg-white/[0.02] text-stone-400 hover:text-stone-200"
                      }`}
                    >
                      {lang === "uk" ? PERIOD_LABELS[p].uk : PERIOD_LABELS[p].en}
                    </button>
                  ))}

                  <span className="mx-1 hidden h-4 w-px bg-white/10 sm:inline-block" />

                  {/* Diet Pills */}
                  {["Carnivore", "Herbivore", "Omnivore", "Piscivore"].map((d) => (
                    <button
                      key={d}
                      onClick={() => setDiet((prev) => (prev === d ? "" : d))}
                      className={`rounded-lg border px-2.5 py-1.5 font-medium transition ${
                        diet === d
                          ? DIET_LABELS[d].color
                          : "border-white/10 bg-white/[0.02] text-stone-400 hover:text-stone-200"
                      }`}
                    >
                      {lang === "uk" ? DIET_LABELS[d].uk : DIET_LABELS[d].en}
                    </button>
                  ))}
                </div>

                {hasFilters && (
                  <button
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-stone-300 transition hover:border-amber-400/50 hover:text-amber-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {lang === "uk" ? "Скинути" : "Reset"}
                  </button>
                )}
              </div>
            </section>

            {/* Results Counter */}
            <div className="mb-4 flex items-center justify-between text-xs text-stone-400">
              <span>
                {loading
                  ? lang === "uk"
                    ? "Запит до PostgreSQL..."
                    : "Querying PostgreSQL..."
                  : lang === "uk"
                    ? `Знайдено екземплярів: ${dinosaurs.length}`
                    : `Showing ${dinosaurs.length} specimens`}
              </span>
              {compareSlugs.length > 0 && (
                <button
                  onClick={() => setCompareSlugs([])}
                  className="text-amber-300 hover:underline"
                >
                  {lang === "uk" ? "Очистити вибір порівняння" : "Clear comparison selection"}
                </button>
              )}
            </div>

            {/* Specimen Cards Grid */}
            {dinosaurs.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#131922] p-12 text-center">
                <p className="font-display text-xl text-stone-200">
                  {lang === "uk"
                    ? "За вашим запитом нічого не знайдено"
                    : "No specimens matched your filters"}
                </p>
                <p className="mt-1 text-sm text-stone-400">
                  {lang === "uk"
                    ? "Спробуйте змінити фільтри або скинути пошук."
                    : "Try relaxing your period, diet, or search criteria."}
                </p>
                <button
                  onClick={resetFilters}
                  className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-stone-950 hover:bg-amber-400"
                >
                  {lang === "uk" ? "Показати всі екземпляри" : "Show All Specimens"}
                </button>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {dinosaurs.map((dino) => {
                  const isCompared = compareSlugs.includes(dino.slug);
                  const dietStyle =
                    DIET_LABELS[dino.diet] || DIET_LABELS.Herbivore;

                  return (
                    <article
                      key={dino.slug}
                      onClick={() => setActiveSpecimen(dino)}
                      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131922] transition duration-200 hover:-translate-y-0.5 hover:border-amber-400/45 hover:shadow-xl hover:shadow-black/40"
                    >
                      {/* Museum Image Stage */}
                      <div className="specimen-stage relative flex h-52 items-center justify-center overflow-hidden p-4">
                        <img
                          src={dino.image_url}
                          alt={lang === "uk" ? dino.name_uk : dino.name_en}
                          loading="lazy"
                          className="max-h-44 w-auto max-w-full object-contain transition duration-300 group-hover:scale-[1.04]"
                        />

                        {/* Top-left badges */}
                        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                          <span className="rounded-md bg-stone-900/85 px-2 py-0.5 font-mono-tech text-[11px] font-medium text-stone-100 backdrop-blur">
                            {lang === "uk"
                              ? PERIOD_LABELS[dino.period]?.uk || dino.period
                              : dino.period}
                          </span>
                          {!dino.is_dinosaur && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-stone-950">
                              <AlertTriangle className="h-3 w-3" />
                              {lang === "uk" ? "НЕ динозавр" : "Not Dino"}
                            </span>
                          )}
                        </div>

                        {/* Skeleton badge */}
                        {dino.skeleton_image_url && (
                          <span
                            title={
                              lang === "uk"
                                ? "Є справжнє музейне фото скелета"
                                : "Includes real museum fossil photo"
                            }
                            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-stone-900/80 px-2.5 py-1 text-[10px] font-medium text-amber-300 backdrop-blur"
                          >
                            <Bone className="h-3 w-3" />
                            {lang === "uk" ? "+ Скелет" : "+ Fossil"}
                          </span>
                        )}
                      </div>

                      {/* Card Body */}
                      <div className="flex flex-1 flex-col p-5">
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                          <span className="truncate font-medium text-amber-300/90">
                            {lang === "uk" ? dino.clade_name_uk : dino.clade_name_en}
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 font-medium ${dietStyle.color}`}
                          >
                            {lang === "uk" ? dietStyle.uk : dietStyle.en}
                          </span>
                        </div>

                        <h2 className="font-display text-xl font-semibold text-stone-100 group-hover:text-amber-200">
                          {lang === "uk" ? dino.name_uk : dino.name_en}
                        </h2>
                        <p className="font-mono-tech text-xs italic text-stone-400">
                          {dino.scientific_name}
                        </p>

                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-stone-300">
                          {lang === "uk" ? dino.summary_uk : dino.summary_en}
                        </p>

                        {/* Specs strip */}
                        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/5 bg-black/25 px-3 py-2 text-center font-mono-tech text-[11px]">
                          <div>
                            <div className="text-stone-500">LEN</div>
                            <div className="font-semibold text-stone-100">
                              {dino.length_m}m
                            </div>
                          </div>
                          <div>
                            <div className="text-stone-500">MASS</div>
                            <div className="font-semibold text-stone-100">
                              {dino.weight_kg >= 1000
                                ? `${(dino.weight_kg / 1000).toFixed(1)}t`
                                : `${dino.weight_kg}kg`}
                            </div>
                          </div>
                          <div>
                            <div className="text-stone-500">ERA</div>
                            <div className="truncate font-semibold text-stone-100">
                              {dino.era_mya.replace(" MYA", "")}
                            </div>
                          </div>
                        </div>

                        {/* Actions Footer */}
                        <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3 text-xs">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => handleLike(dino.slug, e)}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-stone-300 transition hover:border-rose-400/50 hover:text-rose-300"
                            >
                              <Heart className="h-3.5 w-3.5 text-rose-400" />
                              <span className="font-mono-tech">{dino.likes_count}</span>
                            </button>
                            {(dino.notes_count ?? 0) > 0 && (
                              <span className="inline-flex items-center gap-1 text-stone-400">
                                <MessageSquare className="h-3.5 w-3.5" />
                                {dino.notes_count}
                              </span>
                            )}
                          </div>

                          <button
                            onClick={(e) => toggleCompare(dino.slug, e)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-medium transition ${
                              isCompared
                                ? "border-amber-400/60 bg-amber-500/20 text-amber-200"
                                : "border-white/10 bg-white/[0.02] text-stone-400 hover:border-white/25 hover:text-stone-200"
                            }`}
                          >
                            {isCompared ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                {lang === "uk" ? "Обрано" : "Selected"}
                              </>
                            ) : (
                              <>
                                <Scale className="h-3.5 w-3.5" />
                                {lang === "uk" ? "Порівняти" : "Compare"}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      {/* Specimen Details Modal */}
      {activeSpecimen && (
        <SpecimenModal
          dinosaur={activeSpecimen}
          lang={lang}
          onClose={() => setActiveSpecimen(null)}
          onLike={handleLike}
          onSearchGenus={(genus) => {
            setViewMode("grid");
            setSearchInput(genus);
          }}
        />
      )}

      {/* Side-by-Side Comparison Modal */}
      {showCompare && comparePair && (
        <CompareModal
          specimens={comparePair}
          lang={lang}
          onClose={() => setShowCompare(false)}
        />
      )}

      {/* Add New Specimen Modal */}
      {showAddModal && (
        <AddSpecimenModal
          clades={clades}
          lang={lang}
          onClose={() => setShowAddModal(false)}
          onCreated={async () => {
            await Promise.all([fetchCatalog(), fetchClades()]);
          }}
        />
      )}
    </div>
  );
}
