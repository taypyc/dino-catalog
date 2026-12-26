"use client";

import { useEffect, useState } from "react";
import {
  X,
  Heart,
  Ruler,
  Scale,
  MapPin,
  Clock,
  Sparkles,
  MessageSquare,
  Send,
  Bone,
  Image as ImageIcon,
  AlertTriangle,
} from "lucide-react";
import type { Dinosaur, SpecimenNote } from "@/lib/types";

interface Props {
  dinosaur: Dinosaur;
  lang: "uk" | "en";
  onClose: () => void;
  onLike: (slug: string) => Promise<void>;
  onSearchGenus: (genus: string) => void;
}

export default function SpecimenModal({
  dinosaur,
  lang,
  onClose,
  onLike,
  onSearchGenus,
}: Props) {
  const [imageMode, setImageMode] = useState<"restoration" | "skeleton">("restoration");
  const [notes, setNotes] = useState<SpecimenNote[]>([]);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [authorName, setAuthorName] = useState("");
  const [noteText, setNoteText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  useEffect(() => {
    setImageMode("restoration");
    let active = true;
    setLoadingNotes(true);
    fetch(`/api/dinosaurs/${encodeURIComponent(dinosaur.slug)}`)
      .then((r) => r.json())
      .then((data) => {
        if (active && Array.isArray(data.notes)) {
          setNotes(data.notes);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingNotes(false);
      });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [dinosaur.slug, onClose]);

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!authorName.trim() || !noteText.trim()) return;
    setSubmitting(true);
    setNoteError(null);
    try {
      const res = await fetch(`/api/dinosaurs/${encodeURIComponent(dinosaur.slug)}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author_name: authorName.trim(),
          note_text: noteText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNoteError(data.error || "Failed to save note");
      } else {
        setNotes((prev) => [data.note, ...prev]);
        setNoteText("");
      }
    } catch {
      setNoteError("Network error while saving note");
    } finally {
      setSubmitting(false);
    }
  }

  const maxScaleRef = Math.max(dinosaur.length_m, 12, 1.8);
  const dinoBarPct = Math.max(6, Math.round((dinosaur.length_m / maxScaleRef) * 100));
  const busBarPct = Math.round((12 / maxScaleRef) * 100);
  const humanBarPct = Math.max(4, Math.round((1.8 / maxScaleRef) * 100));

  const displayedImg =
    imageMode === "skeleton" && dinosaur.skeleton_image_url
      ? dinosaur.skeleton_image_url
      : dinosaur.image_url;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-amber-200/15 bg-[#121720] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-stone-200 transition hover:bg-black/90 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Visual Showcase */}
        <div className="specimen-stage relative flex min-h-[280px] max-h-[420px] w-full items-center justify-center overflow-hidden p-6 sm:p-8">
          <img
            src={displayedImg}
            alt={lang === "uk" ? dinosaur.name_uk : dinosaur.name_en}
            className="max-h-[360px] w-auto max-w-full rounded-lg object-contain drop-shadow-md"
          />

          {dinosaur.skeleton_image_url && (
            <div className="absolute bottom-4 left-4 flex gap-1.5 rounded-full bg-stone-900/85 p-1 backdrop-blur">
              <button
                onClick={() => setImageMode("restoration")}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  imageMode === "restoration"
                    ? "bg-amber-500 text-stone-950"
                    : "text-stone-200 hover:text-white"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {lang === "uk" ? "Реконструкція" : "Life Restoration"}
              </button>
              <button
                onClick={() => setImageMode("skeleton")}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  imageMode === "skeleton"
                    ? "bg-amber-500 text-stone-950"
                    : "text-stone-200 hover:text-white"
                }`}
              >
                <Bone className="h-3.5 w-3.5" />
                {lang === "uk" ? "Музейний скелет" : "Museum Fossil"}
              </button>
            </div>
          )}
        </div>

        {/* Details Body */}
        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium">
                {!dinosaur.is_dinosaur ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-amber-300 border border-amber-500/30">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {lang === "uk" ? "НЕ динозавр" : "Not a Dinosaur"}
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-300 border border-emerald-500/25">
                    {dinosaur.dino_order} ·{" "}
                    {lang === "uk" ? dinosaur.parent_group_uk : dinosaur.parent_group_en}
                  </span>
                )}
                <span className="rounded-full bg-white/5 px-2.5 py-1 text-stone-300 border border-white/10">
                  {lang === "uk" ? dinosaur.clade_name_uk : dinosaur.clade_name_en}
                </span>
              </div>

              <h2 className="font-display text-3xl font-semibold text-stone-100">
                {lang === "uk" ? dinosaur.name_uk : dinosaur.name_en}
              </h2>
              <p className="mt-0.5 font-mono-tech text-sm italic text-amber-400/90">
                {dinosaur.scientific_name}
              </p>
            </div>

            <button
              onClick={() => onLike(dinosaur.slug)}
              className="flex items-center gap-2 rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-500/20"
            >
              <Heart className="h-4 w-4 fill-rose-400 text-rose-400" />
              <span>{dinosaur.likes_count}</span>
            </button>
          </div>

          <p className="text-base leading-relaxed text-stone-300">
            {lang === "uk" ? dinosaur.summary_uk : dinosaur.summary_en}
          </p>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-stone-400">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                {lang === "uk" ? "Епоха" : "Geological Era"}
              </div>
              <div className="mt-1 font-semibold text-stone-100">{dinosaur.period}</div>
              <div className="font-mono-tech text-xs text-stone-400">{dinosaur.era_mya}</div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-stone-400">
                <Ruler className="h-3.5 w-3.5 text-amber-400" />
                {lang === "uk" ? "Довжина / Висота" : "Length / Height"}
              </div>
              <div className="mt-1 font-semibold text-stone-100">
                {dinosaur.length_m} m
              </div>
              <div className="font-mono-tech text-xs text-stone-400">
                H: {dinosaur.height_m} m
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-stone-400">
                <Scale className="h-3.5 w-3.5 text-amber-400" />
                {lang === "uk" ? "Маса / Харчування" : "Mass / Diet"}
              </div>
              <div className="mt-1 font-semibold text-stone-100">
                {dinosaur.weight_kg >= 1000
                  ? `${(dinosaur.weight_kg / 1000).toFixed(1)} t`
                  : `${dinosaur.weight_kg} kg`}
              </div>
              <div className="font-mono-tech text-xs text-stone-400">{dinosaur.diet}</div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <div className="flex items-center gap-1.5 text-xs text-stone-400">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                {lang === "uk" ? "Регіон знахідок" : "Fossil Region"}
              </div>
              <div className="mt-1 text-sm font-medium text-stone-100">
                {lang === "uk" ? dinosaur.region_uk : dinosaur.region_en}
              </div>
            </div>
          </div>

          {/* Key Adaptation & Visual Scale Comparison */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-4 w-4" />
                {lang === "uk" ? "Ключова еволюційна ознака" : "Key Evolutionary Adaptation"}
              </div>
              <p className="mt-2 text-sm text-stone-200">
                {lang === "uk" ? dinosaur.key_feature_uk : dinosaur.key_feature_en}
              </p>

              <div className="mt-4">
                <div className="mb-2 text-xs text-stone-400">
                  {lang === "uk"
                    ? "Інші відомі роди цієї групи (клік для пошуку):"
                    : "Notable genera in this clade (click to search):"}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {dinosaur.notable_genera.map((g) => (
                    <button
                      key={g}
                      onClick={() => {
                        onSearchGenus(g);
                        onClose();
                      }}
                      className="rounded-md border border-white/10 bg-black/30 px-2 py-1 font-mono-tech text-xs text-stone-300 transition hover:border-amber-400/50 hover:text-amber-200"
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Scale Bar */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone-400">
                {lang === "uk" ? "Порівняння масштабу (довжина)" : "Scale Comparison (Length)"}
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="mb-1 flex justify-between text-stone-200">
                    <span>{lang === "uk" ? dinosaur.name_uk : dinosaur.name_en}</span>
                    <span className="font-mono-tech text-amber-300">{dinosaur.length_m} m</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300"
                      style={{ width: `${dinoBarPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-stone-400">
                    <span>{lang === "uk" ? "Міський автобус" : "City Bus"}</span>
                    <span className="font-mono-tech">12.0 m</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-sky-400/70"
                      style={{ width: `${busBarPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-stone-400">
                    <span>{lang === "uk" ? "Людина (зріст)" : "Human (height)"}</span>
                    <span className="font-mono-tech">1.8 m</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-emerald-400/70"
                      style={{ width: `${humanBarPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* PostgreSQL Persisted Field Notes */}
          <div className="border-t border-white/10 pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-stone-100">
                <MessageSquare className="h-4 w-4 text-amber-400" />
                {lang === "uk"
                  ? `Палеонтологічні нотатки (PostgreSQL) · ${notes.length}`
                  : `Paleontology Field Notes (PostgreSQL) · ${notes.length}`}
              </h3>
            </div>

            <form onSubmit={handleAddNote} className="mb-4 grid gap-2 sm:grid-cols-[180px_1fr_auto]">
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder={lang === "uk" ? "Ваше ім'я" : "Your name"}
                required
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none"
              />
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={
                  lang === "uk"
                    ? "Додати науковий факт або коментар у базу PostgreSQL..."
                    : "Add a fossil note or observation to PostgreSQL..."
                }
                required
                className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-400/60 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-stone-950 transition hover:bg-amber-400 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {lang === "uk" ? "Зберегти" : "Post"}
              </button>
            </form>

            {noteError && (
              <p className="mb-3 text-xs text-rose-400">{noteError}</p>
            )}

            {loadingNotes ? (
              <p className="text-xs text-stone-500">
                {lang === "uk" ? "Завантаження нотаток..." : "Loading notes..."}
              </p>
            ) : notes.length === 0 ? (
              <p className="text-xs text-stone-500">
                {lang === "uk"
                  ? "Нотаток ще немає — станьте першим, хто додасть запис."
                  : "No field notes yet. Be the first to add one."}
              </p>
            ) : (
              <div className="space-y-2.5">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
                  >
                    <div className="flex items-center justify-between text-xs text-stone-400">
                      <span className="font-semibold text-amber-300/90">{n.author_name}</span>
                      <span className="font-mono-tech">
                        {new Date(n.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-stone-200">{n.note_text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
