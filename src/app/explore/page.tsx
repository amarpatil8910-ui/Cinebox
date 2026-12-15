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
import { MoviePoster } from "@/components/MoviePoster";
import { useCinesay } from "@/context/CinesayContext";
import {
  discoverRegionalMovies,
  MediaFilter,
  searchAllMedia,
} from "@/lib/tmdb";
import { MovieSummary } from "@/types/cinesay";
import { cn, getMediaHref, getReleaseYear } from "@/lib/utils";

type MediaTypeFilter = "all" | "movies" | "tv";
type CategoryFilter =
  | "global"
  | "indian"
  | "korean"
  | "japanese"
  | "european"
  | "indie";

// Dual-filter system: format pills (purple) and region/category pills
// (yellow) keep independent state and combine to filter results.
const MEDIA_FILTERS: Array<{
  key: MediaTypeFilter;
  label: string;
  media: MediaFilter;
}> = [
  { key: "all", label: "All", media: "all" },
  { key: "movies", label: "Movies", media: "movie" },
  { key: "tv", label: "TV Series", media: "tv" },
];

const CATEGORY_FILTERS: Array<{
  key: CategoryFilter;
  label: string;
  region: string;
}> = [
  { key: "global", label: "Global Trending", region: "all" },
  { key: "indian", label: "Indian & Bollywood", region: "indian" },
  { key: "korean", label: "Korean", region: "korean" },
  { key: "japanese", label: "Japanese", region: "japanese" },
  { key: "european", label: "European", region: "european" },
  { key: "indie", label: "Indie Gems", region: "indie" },
];

export default function ExplorePage() {
  const { isInWatchlist, toggleWatchlist } = useCinesay();
  const [query, setQuery] = useState("");
  const [mediaType, setMediaType] = useState<MediaTypeFilter>("all");
  const [category, setCategory] = useState<CategoryFilter>("global");
  const [items, setItems] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const activeMedia =
    MEDIA_FILTERS.find((f) => f.key === mediaType) ?? MEDIA_FILTERS[0];
  const activeCategory =
    CATEGORY_FILTERS.find((f) => f.key === category) ??
    CATEGORY_FILTERS[0];
  const headingLabel =
    activeMedia.key === "all"
      ? activeCategory.label
      : `${activeCategory.label} ${activeMedia.label}`;

  useEffect(() => {
    let activeRequest = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      const mediaFilter: MediaFilter =
        mediaType === "movies" ? "movie" : mediaType;
      const region =
        CATEGORY_FILTERS.find((f) => f.key === category)?.region ?? "all";
      const results = query.trim()
        ? await searchAllMedia(query, mediaFilter)
        : await discoverRegionalMovies(region, mediaFilter);
      if (activeRequest) {
        setItems(results);
        setLoading(false);
      }
    }, 300);

    return () => {
      activeRequest = false;
      clearTimeout(timer);
    };
  }, [query, mediaType, category]);

  return (
    <div>
      {/* Mobile centered Explore title bar */}
      <div className="sticky top-0 z-30 -mx-4 flex items-center justify-center border-b border-white/10 bg-[#0b0d12]/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 md:hidden">
        <h1 className="text-center text-base font-bold tracking-tight text-white">
          Explore
        </h1>
      </div>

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
      <div className="sticky top-[49px] z-20 -mx-1 bg-[#0F1014]/95 px-1 pt-2.5 backdrop-blur-md md:top-0">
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

        {/* Dual filter pills: purple = format (media type), yellow = region/category */}
        <div className="no-scrollbar mt-4 mb-6 flex items-center gap-2 overflow-x-auto pb-1">
          {MEDIA_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setMediaType(f.key)}
              aria-pressed={mediaType === f.key}
              className={cn(
                "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full text-sm font-medium whitespace-nowrap transition-all shrink-0",
                mediaType === f.key
                  ? "border border-transparent bg-violet-500 font-semibold text-white shadow-[0_0_12px_rgba(139,92,246,0.35)]"
                  : "border border-white/10 bg-[#1c1e26] text-zinc-300 hover:bg-white/10"
              )}
            >
              {f.label}
            </button>
          ))}
          <span
            className="mx-1 h-5 w-px shrink-0 bg-white/15"
            aria-hidden="true"
          />
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setCategory(f.key)}
              aria-pressed={category === f.key}
              className={cn(
                "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full text-sm font-medium whitespace-nowrap transition-all shrink-0",
                category === f.key
                  ? "border border-transparent bg-[#F5C518] font-semibold text-[#0F1014] shadow-[0_0_12px_rgba(245,197,24,0.35)]"
                  : "border border-white/10 bg-[#1c1e26] text-zinc-300 hover:bg-white/10"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      <section className="mb-8">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            {query.trim() ? `Results for "${query.trim()}"` : headingLabel}
          </h2>
          <span className="text-xs text-zinc-400">{items.length} titles</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-4 gap-2 sm:gap-3 md:grid-cols-5 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[2/3] animate-pulse rounded-xl bg-[#181A20]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="cinesay-card flex flex-col items-center justify-center p-4 py-10 text-center">
            <Film className="mb-2 h-6 w-6 text-zinc-400" />
            <p className="text-base font-bold text-zinc-100">No titles found</p>
            <p className="mt-1 text-sm leading-relaxed text-zinc-400">
              Try searching a title in English or switching the filter pill above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:gap-3 md:grid-cols-5 lg:grid-cols-6">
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
                    <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-white/5 md:rounded-none">
                      <MoviePoster
                        movieId={item.id}
                        title={item.title}
                        posterPath={item.poster_path}
                        releaseDate={item.release_date}
                        size="w500"
                        className="aspect-[2/3] w-full transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </div>
                  </Link>

                  {/* MOVIE / SERIES Badge */}
                  <span
                    className={cn(
                      "pointer-events-none absolute top-1 left-1 rounded px-1 py-0.5 text-[8px] font-bold tracking-wider uppercase backdrop-blur-md md:top-2.5 md:left-2.5 md:rounded-md md:px-1.5 md:text-xs",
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
                    className={`absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full backdrop-blur-md transition-all md:top-2.5 md:right-2.5 md:h-8 md:w-8 ${
                      saved
                        ? "bg-[#F5C518] text-[#0F1014]"
                        : "bg-black/60 text-white/85 opacity-90 hover:bg-black/85"
                    }`}
                  >
                    {saved ? (
                      <Check className="h-3.5 w-3.5 md:h-4 md:w-4" strokeWidth={2.5} />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5 md:h-4 md:w-4" />
                    )}
                  </button>

                  <Link href={href} className="block md:mt-2">
                    <p className="mt-1 truncate text-[11px] font-medium leading-tight text-white group-hover:text-[#F5C518] md:mt-0 md:text-sm md:leading-snug md:text-zinc-100">
                      {item.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] text-white/60 md:justify-between md:text-xs md:text-zinc-400">
                      <span>{getReleaseYear(item.release_date)}</span>
                      {item.vote_average > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#F5C518]">
                          <Star className="h-3 w-3 fill-[#F5C518] md:h-3.5 md:w-3.5" />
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
