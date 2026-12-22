"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { MoviePoster } from "@/components/MoviePoster";
import { cn, getMediaHref } from "@/lib/utils";
import { getTrendingAll } from "@/lib/tmdb";
import { MovieSummary } from "@/types/cinesay";

const GRID_CLASSES = cn(
  "grid gap-2 sm:gap-3",
  "grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7"
);

export default function PopularPage() {
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([1, 2, 3].map((page) => getTrendingAll("all", page))).then(
      (pages) => {
        if (cancelled) return;
        const combined = pages.flat();
        const seen = new Set<number>();
        const unique = combined.filter((m) => {
          if (seen.has(m.id)) return false;
          seen.add(m.id);
          return true;
        });
        setMovies(unique.slice(0, 60));
        setLoading(false);
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="bg-[#0F1014] min-h-screen">
      {/* Minimal sticky header */}
      <header className="sticky top-0 z-20 bg-[#0F1014]/95 backdrop-blur border-b border-white/[0.07] px-4 h-12 flex items-center">
        <Link
          href="/"
          className="flex items-center gap-1 text-sm text-zinc-300 hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Films</span>
        </Link>
        <div className="flex-1 text-center text-base font-bold text-white">
          Popular This Week
        </div>
        <div className="w-16" />
      </header>

      <main className="px-2.5 sm:px-4 py-3 pt-[76px]">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className={GRID_CLASSES}>
              {Array.from({ length: 28 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[2/3] rounded-lg bg-[#181A20] border border-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className={GRID_CLASSES}>
              {movies.map((movie) => (
                <Link
                  key={movie.id}
                  href={getMediaHref(movie)}
                  className="block"
                >
                  <MoviePoster
                    movieId={movie.id}
                    title={movie.title}
                    posterPath={movie.poster_path}
                    releaseDate={movie.release_date}
                    size="w342"
                    compact
                    className={cn(
                      "aspect-[2/3] w-full rounded-lg overflow-hidden shrink-0 bg-[#181A20] border border-white/[0.07] hover:border-[#F5C518]/60 transition-colors"
                    )}
                  />
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
