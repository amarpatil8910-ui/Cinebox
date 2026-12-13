"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  Film,
  Search,
  Star,
  X,
} from "lucide-react";
import { TopHeader } from "@/components/TopHeader";
import { MoviePoster } from "@/components/MoviePoster";
import { useCinebox } from "@/context/CineboxContext";
import {
  discoverRegionalMovies,
  MediaFilter,
  searchAllMedia,
} from "@/lib/tmdb";
import { MovieSummary } from "@/types/cinebox";
import { cn, getMediaHref, getReleaseYear } from "@/lib/utils";

const MEDIA_FILTERS: Array<{ key: MediaFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "movie", label: "Movies" },
  { key: "tv", label: "TV Series" },
];

const REGION_FILTERS = [
  { key: "all", label: "Global Trending" },
  { key: "indian", label: "Indian & Bollywood" },
  { key: "korean", label: "Korean" },
  { key: "japanese", label: "Japanese" },
  { key: "european", label: "European" },
  { key: "indie", label: "Indie Gems" },
];

export default function ExplorePage() {
  const { isInWatchlist, toggleWatchlist } = useCinebox();
  const [query, setQuery] = useState("");
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");
  const [region, setRegion] = useState("all");
  const [items, setItems] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      const results = query.trim()
        ? await searchAllMedia(query, mediaFilter)
        : await discoverRegionalMovies(region, mediaFilter);
      if (active) {
        setItems(results);
        setLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, region, mediaFilter]);

  return (
    <div>
      <TopHeader subtitle="Global Movies & Series" />

      {/* Desktop Page Title */}
      <div className="mb-2 hidden items-center justify-between py-2 md:flex">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Explore Global Cinema
          </h1>
          <p className="text-xs text-zinc-400">
            Search movies &amp; TV series worldwide across genres and regions
          </p>
        </div>
      </div>

      {/* Sticky Search + Filter Top Strip */}
      <div className="sticky top-0 z-20 -mx-1 bg-[#0F1014]/95 px-1 pt-2.5 backdrop-blur-md">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all global movies & TV series — Hollywood, Bollywood, K-dramas, anime..."
            className="w-full rounded-xl border border-white/[0.07] bg-[#181A20] py-2.5 pr-10 pl-10 text-sm text-zinc-100 placeholder-zinc-400 focus:border-[#F5C518]/60 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-zinc-100"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Media Type Pills + Regional Cinema Pills */}
        <div className="no-scrollbar mt-4 mb-6 flex items-center gap-2.5 overflow-x-auto pb-1">
          {MEDIA_FILTERS.map((mf) => (
            <button
              key={mf.key}
              type="button"
              onClick={() => setMediaFilter(mf.key)}
              className={cn(
                "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full text-sm font-medium whitespace-nowrap transition-all shrink-0",
                mediaFilter === mf.key
                  ? "border border-transparent bg-[#7C5CFF] text-white shadow-[0_0_12px_rgba(124,92,255,0.35)]"
                  : "border border-white/10 bg-[#181A20] text-zinc-300 hover:text-white"
              )}
            >
              {mf.label}
            </button>
          ))}
          {!query.trim() && (
            <>
              <span className="mx-1 h-5 w-px shrink-0 bg-white/10" />
              {REGION_FILTERS.map((rf) => (
                <button
                  key={rf.key}
                  type="button"
                  onClick={() => setRegion(rf.key)}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full text-sm font-medium whitespace-nowrap transition-all shrink-0",
                    region === rf.key
                      ? "border border-transparent bg-[#F5C518] text-[#0F1014]"
                      : "border border-white/10 bg-[#181A20] text-zinc-300 hover:text-white"
                  )}
                >
                  {rf.label}
                </button>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Results Grid */}
      <section className="mb-8">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            {query.trim()
              ? `Results for "${query.trim()}"`
              : REGION_FILTERS.find((r) => r.key === region)?.label}
          </h2>
          <span className="text-xs text-zinc-400">{items.length} titles</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[2/3] animate-pulse rounded-xl bg-[#181A20]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="cinebox-card flex flex-col items-center justify-center p-4 py-10 text-center">
            <Film className="mb-2 h-6 w-6 text-zinc-400" />
            <p className="text-base font-bold text-zinc-100">No titles found</p>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">
              Try searching a title in English or switching the Movies / TV Series filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {items.map((item) => {
              const saved = isInWatchlist(item.id);
              const isSeries = item.media_type === "tv";
              const href = getMediaHref(item);

              return (
                <div
                  key={`${item.media_type ?? "movie"}-${item.id}`}
                  className="group relative"
                >
                  <Link href={href} className="block">
                    <MoviePoster
                      movieId={item.id}
                      title={item.title}
                      posterPath={item.poster_path}
                      releaseDate={item.release_date}
                      size="w500"
                      className="aspect-[2/3] w-full transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  </Link>

                  {/* MOVIE / SERIES Badge */}
                  <span
                    className={cn(
                      "pointer-events-none absolute top-2.5 left-2.5 rounded-md px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase backdrop-blur-md",
                      isSeries
                        ? "bg-[#7C5CFF]/90 text-white shadow-sm"
                        : "bg-black/70 text-[#F4F4F6] border border-white/10"
                    )}
                  >
                    {isSeries ? "SERIES" : "MOVIE"}
                  </span>

                  <button
                    type="button"
                    onClick={() => toggleWatchlist(item)}
                    aria-label={saved ? "Remove from watchlist" : "Add to watchlist"}
                    className={`absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-all ${
                      saved
                        ? "bg-[#F5C518] text-[#0F1014]"
                        : "bg-black/60 text-white/85 opacity-90 hover:bg-black/85"
                    }`}
                  >
                    {saved ? (
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                  </button>

                  <Link href={href} className="mt-2 block">
                    <p className="truncate text-sm font-medium leading-snug text-zinc-100 group-hover:text-[#F5C518]">
                      {item.title}
                    </p>
                    <div className="mt-0.5 flex items-center justify-between text-xs text-zinc-400">
                      <span>{getReleaseYear(item.release_date)}</span>
                      {item.vote_average > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#F5C518]">
                          <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                          {item.vote_average.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
