"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Search, Star, X, Check } from "lucide-react";
import { MovieSummary } from "@/types/cinesay";
import { getTrendingAll, MediaFilter, searchAllMedia } from "@/lib/tmdb";
import { cn, getReleaseYear } from "@/lib/utils";
import { MoviePoster } from "@/components/MoviePoster";

interface MovieSearchPickerProps {
  onSelect: (movie: MovieSummary) => void;
  placeholder?: string;
  autoFocus?: boolean;
  isSelected?: (movie: MovieSummary) => boolean;
  onToggle?: (movie: MovieSummary) => void;
  selectedFilms?: MovieSummary[];
}

const MEDIA_FILTERS: Array<{ key: MediaFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "movie", label: "Movies" },
  { key: "tv", label: "TV Series" },
];

export function MovieSearchPicker({
  onSelect,
  placeholder = "Search global movies & TV series (Hollywood, Bollywood, Korean, anime...)",
  autoFocus = false,
  isSelected,
  onToggle,
  selectedFilms,
}: MovieSearchPickerProps) {
  const [query, setQuery] = useState("");
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");
  const [results, setResults] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      const data = query.trim()
        ? await searchAllMedia(query, mediaFilter)
        : await getTrendingAll(mediaFilter);
      if (!cancelled) {
        setResults(data.slice(0, 14));
        setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, mediaFilter]);

  // When the search is empty and a selectedFilms list is provided, pin the
  // selected films at the top (in add order) above the trending suggestions.
  const displayResults = useMemo(() => {
    if (query.trim()) return results; // live search results
    if (selectedFilms && selectedFilms.length > 0) {
      const trending = results.filter(
        (r) => !selectedFilms.some((s) => s.id === r.id)
      );
      return [...selectedFilms, ...trending];
    }
    return results;
  }, [query, results, selectedFilms]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-white/10 bg-[#0F1014] py-2.5 pr-9 pl-10 text-sm text-[#F4F4F6] placeholder-zinc-500 focus:border-[#F5C518]/60 focus:outline-none md:text-[15px]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F4F4F6]"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter Pills: All / Movies / TV Series */}
      <div className="flex items-center gap-1.5">
        {MEDIA_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setMediaFilter(f.key)}
            className={cn(
              "rounded-full px-3.5 py-1 text-xs font-semibold transition-colors md:text-sm",
              mediaFilter === f.key
                ? "bg-[#F5C518] text-[#0F1014]"
                : "border border-white/10 bg-[#0F1014] text-zinc-400 hover:text-[#F4F4F6]"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
        {loading && displayResults.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-sm text-zinc-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#F5C518]" />
            Searching global movies &amp; series...
          </div>
        ) : displayResults.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-400">
            No titles matched &ldquo;{query}&rdquo;.
          </p>
        ) : (
          displayResults.map((item) => {
            const isSeries = item.media_type === "tv";
            const key = `${item.media_type ?? "movie"}-${item.id}`;
            const selected = isSelected?.(item) ?? false;
            const rowClass =
              "flex w-full items-center gap-3 rounded-xl border border-transparent bg-[#0F1014]/60 p-2.5 transition-colors hover:border-white/10 hover:bg-[#0F1014]";
            const content = (
              <>
                <MoviePoster
                  movieId={item.id}
                  title={item.title}
                  posterPath={item.poster_path}
                  releaseDate={item.release_date}
                  size="w185"
                  compact
                  className="h-14 w-10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold leading-snug text-white md:text-base">
                      {item.title}
                    </p>
                    <span
                      className={cn(
                        "shrink-0 rounded-md px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase",
                        isSeries
                          ? "bg-[#7C5CFF]/25 text-[#C4B5FD] ring-1 ring-[#7C5CFF]/40"
                          : "bg-white/10 text-zinc-300"
                      )}
                    >
                      {isSeries ? "SERIES" : "MOVIE"}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-400 md:text-sm">
                    <span>{getReleaseYear(item.release_date)}</span>
                    {item.vote_average > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[#F5C518]">
                        <Star className="h-3 w-3 fill-[#F5C518]" />
                        {item.vote_average.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
                {onToggle && isSelected && (
                  <button
                    type="button"
                    onClick={() => onToggle(item)}
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors",
                      selected
                        ? "border-transparent bg-[#F5C518] text-black hover:bg-[#ffd234]"
                        : "border-[#F5C518]/30 bg-[#F5C518]/15 text-[#F5C518] hover:bg-[#F5C518]/25"
                    )}
                    aria-label={selected ? "Remove from list" : "Add to list"}
                  >
                    {selected ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                  </button>
                )}
              </>
            );

            if (onToggle) {
              return (
                <div key={key} className={rowClass}>
                  {content}
                </div>
              );
            }

            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelect(item)}
                className={`${rowClass} text-left`}
              >
                {content}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
