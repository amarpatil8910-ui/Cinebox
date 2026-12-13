"use client";

import React, { useState } from "react";
import { Film } from "lucide-react";
import { getPosterUrl } from "@/lib/tmdb";
import { cn, getMoviePalette, getReleaseYear } from "@/lib/utils";

interface MoviePosterProps {
  movieId: number;
  title: string;
  posterPath: string | null | undefined;
  releaseDate?: string | null;
  size?: "w185" | "w342" | "w500" | "w780";
  className?: string;
  compact?: boolean;
}

export function MoviePoster({
  movieId,
  title,
  posterPath,
  releaseDate,
  size = "w500",
  className,
  compact = false,
}: MoviePosterProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const url = !imgFailed ? getPosterUrl(posterPath, size) : null;
  const year = getReleaseYear(releaseDate);
  const palette = getMoviePalette(movieId);

  if (!url) {
    return (
      <div
        className={cn(
          "relative flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 select-none",
          compact ? "p-2.5" : "p-4",
          className
        )}
        style={{
          background: `linear-gradient(155deg, ${palette.secondary} 0%, #14161C 62%, #0F1014 100%)`,
        }}
      >
        <div
          className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full blur-2xl opacity-45"
          style={{ backgroundColor: palette.primary }}
        />
        <div className="relative z-10 flex items-center justify-between">
          <span
            className="inline-block h-1 w-6 rounded-full"
            style={{ backgroundColor: palette.primary }}
          />
          <Film className={cn("text-white/30", compact ? "h-3 w-3" : "h-3.5 w-3.5")} />
        </div>

        <div className="relative z-10 space-y-1">
          <p
            className={cn(
              "font-semibold tracking-tight text-[#F4F4F6] leading-snug line-clamp-3",
              compact ? "text-xs" : "text-sm md:text-base"
            )}
          >
            {title}
          </p>
          <p className="text-xs font-medium text-zinc-400">
            {year}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-[#14161C] border border-white/[0.06]",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={`${title} (${year})`}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300"
      />
    </div>
  );
}
