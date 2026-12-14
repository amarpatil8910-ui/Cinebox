"use client";

import React, { Suspense, use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Heart,
  Layers,
  Send,
  Sparkles,
  Star,
  Tv,
} from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { getBackdropUrl, getMovieDetails, getPosterUrl } from "@/lib/tmdb";
import { MediaType, MovieDetails } from "@/types/cinesay";
import { MoviePoster } from "@/components/MoviePoster";
import { StarRatingDisplay } from "@/components/StarRating";
import { ReviewCard } from "@/components/ReviewCard";
import { cn, formatRuntime, getMoviePalette, getReleaseYear } from "@/lib/utils";

function MovieDetailContent({ movieId }: { movieId: number }) {
  const searchParams = useSearchParams();
  const mediaType: MediaType =
    searchParams.get("type") === "tv" ? "tv" : "movie";

  const {
    reviews,
    settings,
    isInWatchlist,
    toggleWatchlist,
    isFavorite,
    toggleFavorite,
    openReviewModal,
    openStoryModal,
    openShareModal,
  } = useCinesay();

  const [movie, setMovie] = useState<MovieDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [dynamicTint, setDynamicTint] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getMovieDetails(movieId, settings.streamingRegion, mediaType).then(
      (res) => {
        if (active) {
          setMovie(res);
          setLoading(false);
        }
      }
    );
    return () => {
      active = false;
    };
  }, [movieId, settings.streamingRegion, mediaType]);

  // Attempt subtle palette extraction from backdrop/poster with deterministic cinema palette fallback
  useEffect(() => {
    if (!movie) return;
    const fallback = getMoviePalette(movie.id);
    const imgUrl = getPosterUrl(movie.poster_path, "w185");
    if (!imgUrl) {
      queueMicrotask(() => setDynamicTint(fallback.glow));
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imgUrl;
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 8;
        canvas.height = 8;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setDynamicTint(fallback.glow);
          return;
        }
        ctx.drawImage(img, 0, 0, 8, 8);
        const data = ctx.getImageData(0, 0, 8, 8).data;
        let r = 0,
          g = 0,
          b = 0;
        const count = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        r = Math.round(r / count);
        g = Math.round(g / count);
        b = Math.round(b / count);
        setDynamicTint(`rgba(${r}, ${g}, ${b}, 0.42)`);
      } catch {
        setDynamicTint(fallback.glow);
      }
    };
    img.onerror = () => setDynamicTint(fallback.glow);
  }, [movie]);

  const friendReviews = useMemo(
    () =>
      reviews.filter(
        (r) =>
          r.movie.id === movieId &&
          (r.movie.media_type ?? "movie") === mediaType
      ),
    [reviews, movieId, mediaType]
  );

  const avgFriendRating = useMemo(() => {
    if (friendReviews.length === 0) return null;
    const total = friendReviews.reduce((acc, r) => acc + r.rating, 0);
    return total / friendReviews.length;
  }, [friendReviews]);

  if (loading || !movie) {
    return (
      <div className="space-y-6 pt-2">
        <div className="h-64 animate-pulse rounded-3xl bg-[#181A20]" />
        <div className="h-8 w-2/3 animate-pulse rounded-xl bg-[#181A20]" />
        <div className="h-24 animate-pulse rounded-2xl bg-[#181A20]" />
      </div>
    );
  }

  const isSeries = (movie.media_type ?? mediaType) === "tv";
  const backdropUrl = getBackdropUrl(movie.backdrop_path, "w1280");
  const saved = isInWatchlist(movie.id);
  const favorited = isFavorite(movie.id, isSeries ? "tv" : "movie");
  const providers =
    movie.watchProviders?.flatrate ||
    movie.watchProviders?.rent ||
    movie.watchProviders?.buy ||
    [];

  const actionButtons = (
    <div className="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onClick={() => openReviewModal(movie)}
        className="col-span-2 flex items-center justify-center gap-2 rounded-2xl bg-[#F5C518] px-4 py-3 text-sm font-bold text-[#0F1014] shadow-[0_6px_22px_rgba(245,197,24,0.3)] transition-transform hover:scale-[1.02]"
      >
        <Star className="h-4 w-4 fill-[#0F1014]" />
        Rate / Review
      </button>

      <button
        type="button"
        onClick={() => toggleWatchlist(movie)}
        className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-xs font-semibold transition-colors md:text-sm ${
          saved
            ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
            : "border-white/10 bg-[#181A20] text-[#F4F4F6] hover:border-white/25"
        }`}
      >
        {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
        {saved ? "Watchlisted" : "Watchlist"}
      </button>

      <button
        type="button"
        onClick={() => toggleFavorite(movie)}
        className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-xs font-semibold transition-colors md:text-sm ${
          favorited
            ? "border-[#F5C518]/60 bg-[#F5C518]/15 text-[#F5C518]"
            : "border-white/10 bg-[#181A20] text-[#F4F4F6] hover:border-[#F5C518]/40"
        }`}
      >
        <Heart
          className={cn(
            "h-4 w-4",
            favorited ? "fill-[#F5C518] text-[#F5C518]" : "text-[#F5C518]"
          )}
        />
        {favorited ? "Favorited" : "Favorite"}
      </button>

      <button
        type="button"
        onClick={() => openStoryModal(movie)}
        className="flex items-center justify-center gap-2 rounded-2xl border border-[#7C5CFF]/40 bg-[#7C5CFF]/15 px-3 py-3 text-xs font-semibold text-[#C4B5FD] transition-colors hover:bg-[#7C5CFF]/25 md:text-sm"
      >
        <Sparkles className="h-4 w-4 text-[#7C5CFF]" />
        Post Story
      </button>

      <button
        type="button"
        onClick={() => openShareModal(movie)}
        className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#181A20] px-3 py-3 text-xs font-semibold text-[#F4F4F6] transition-colors hover:border-[#7C5CFF]/50 md:text-sm"
      >
        <Send className="h-4 w-4 text-[#7C5CFF]" />
        Share
      </button>
    </div>
  );

  return (
    <div className="relative">
      {/* Ambient Backdrop Banner */}
      <div className="pointer-events-none relative -mx-4 -mt-4 h-56 overflow-hidden md:-mx-8 md:-mt-8 md:h-72">
        {backdropUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={backdropUrl}
            alt=""
            className="h-full w-full object-cover opacity-35"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 20%, ${
              dynamicTint || "rgba(124,92,255,0.35)"
            } 0%, rgba(15,16,20,0.78) 60%, #0F1014 100%)`,
          }}
        />
      </div>

      {/* Content Over Backdrop */}
      <div className="relative z-10 -mt-44 md:-mt-56">
        <Link
          href="/explore"
          className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#181A20]/85 px-3.5 py-1.5 text-xs font-semibold text-zinc-100 backdrop-blur-md hover:bg-[#181A20]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>

        {/* Responsive 12-Col Split on Desktop */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Sticky Left Column (4 cols): HD Poster + Quick Actions */}
          <aside className="md:col-span-4 lg:col-span-4">
            <div className="space-y-4 md:sticky md:top-6">
              <MoviePoster
                movieId={movie.id}
                title={movie.title}
                posterPath={movie.poster_path}
                releaseDate={movie.release_date}
                size="w500"
                className="mx-auto aspect-[2/3] w-44 shadow-[0_24px_60px_rgba(0,0,0,0.85)] md:w-full"
              />

              {/* Desktop Action Buttons in Sticky Left Panel */}
              <div className="hidden md:block">{actionButtons}</div>
            </div>
          </aside>

          {/* Right Column (8 cols): Metadata, Synopsis, Providers, Cast, Reviews */}
          <div className="space-y-4 md:col-span-8 lg:col-span-8 md:pt-4">
            <div className="text-center md:text-left">
              <div className="mb-3 flex flex-wrap items-center justify-center gap-2 md:justify-start">
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wider uppercase",
                    isSeries
                      ? "bg-[#7C5CFF] text-white"
                      : "bg-white/15 text-[#F5C518]"
                  )}
                >
                  {isSeries ? "SERIES" : "MOVIE"}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-[#F4F4F6] md:text-sm">
                  {getReleaseYear(movie.release_date)}
                </span>
                {movie.runtime && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-zinc-300 md:text-sm">
                    <Clock className="h-3.5 w-3.5" />
                    {formatRuntime(movie.runtime)}
                    {isSeries ? " / ep" : ""}
                  </span>
                )}
                {isSeries && movie.number_of_seasons && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#7C5CFF]/20 px-2.5 py-0.5 text-xs font-medium text-[#C4B5FD] md:text-sm">
                    <Layers className="h-3.5 w-3.5" />
                    {movie.number_of_seasons} Season
                    {movie.number_of_seasons > 1 ? "s" : ""}
                    {movie.number_of_episodes
                      ? ` • ${movie.number_of_episodes} Eps`
                      : ""}
                  </span>
                )}
              </div>

              <h1 className="text-xl font-bold tracking-tight text-zinc-100 md:text-2xl">
                {movie.title}
              </h1>

              {movie.tagline && (
                <p className="mt-1.5 text-sm italic leading-relaxed text-zinc-400">
                  &ldquo;{movie.tagline}&rdquo;
                </p>
              )}

              {/* Genres */}
              <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
                {movie.genres?.map((g) => (
                  <span
                    key={g.id}
                    className="rounded-full border border-white/10 bg-[#181A20]/80 px-3 py-1 text-xs font-medium text-zinc-200 md:text-sm"
                  >
                    {g.name}
                  </span>
                ))}
              </div>

              {/* Community & Friend Ratings */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 md:justify-start">
                <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#181A20]/85 px-4 py-3">
                  <Star className="h-4 w-4 fill-[#F5C518] text-[#F5C518]" />
                  <div className="text-left">
                    <div className="text-sm font-bold text-white">
                      {movie.vote_average ? (movie.vote_average / 2).toFixed(1) : "—"}{" "}
                      <span className="font-normal text-zinc-300">/ 5</span>
                    </div>
                    <div className="text-xs text-zinc-300">Community</div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-2xl border border-[#7C5CFF]/30 bg-[#181A20]/85 px-4 py-3">
                  <Sparkles className="h-4 w-4 text-[#7C5CFF]" />
                  <div className="text-left">
                    <div className="text-sm font-bold text-white">
                      {avgFriendRating ? avgFriendRating.toFixed(1) : "New"}{" "}
                      {avgFriendRating && (
                        <span className="font-normal text-zinc-300">/ 5</span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-300">
                      Friends ({friendReviews.length})
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile Action Buttons */}
            <div className="md:hidden">{actionButtons}</div>

            {/* Synopsis */}
            <section className="cinesay-card p-3.5 md:p-4">
              <h2 className="mb-2 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                Synopsis
              </h2>
              <p className="text-sm leading-relaxed text-zinc-200 md:text-[15px]">
                {movie.overview || "No synopsis available for this title yet."}
              </p>
            </section>

            {/* Where to Watch */}
            <section className="cinesay-card p-3.5 md:p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <Tv className="h-4 w-4 text-[#F5C518]" />
                <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                  Where to Watch ({settings.streamingRegion})
                </h2>
              </div>
              {providers.length > 0 ? (
                <div className="flex flex-wrap gap-2.5">
                  {providers.map((p) => (
                    <div
                      key={p.provider_id}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0F1014] px-3.5 py-2"
                    >
                      {p.logo_path && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
                          alt={p.provider_name}
                          className="h-5 w-5 rounded-md object-cover"
                        />
                      )}
                      <span className="text-xs font-semibold text-white md:text-sm">
                        {p.provider_name}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-zinc-400">
                  Streaming availability varies by region. Check local platforms or change your region in Settings.
                </p>
              )}
            </section>

            {/* Top Cast Horizontal Scroll */}
            {movie.credits?.cast && movie.credits.cast.length > 0 && (
              <section>
                <h2 className="mb-3 px-1 text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                  Top Cast
                </h2>
                <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-1">
                  {movie.credits.cast.map((actor) => (
                    <div
                      key={actor.id}
                      className="cinesay-card w-40 shrink-0 p-4 text-center"
                    >
                      <div className="mx-auto mb-2.5 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-[#0F1014] text-sm font-bold text-[#F5C518] ring-1 ring-white/10">
                        {actor.profile_path ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                            alt={actor.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          actor.name
                            .split(" ")
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join("")
                        )}
                      </div>
                      <p className="truncate text-base font-bold text-white">
                        {actor.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-zinc-300">
                        {actor.character}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Friend Logs & Reviews */}
            <section className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold tracking-wider text-zinc-400 uppercase md:text-sm">
                  Friends&apos; Activity
                </h2>
                {avgFriendRating && (
                  <StarRatingDisplay rating={avgFriendRating} showNumeric />
                )}
              </div>
              {friendReviews.length === 0 ? (
                <div className="cinesay-card p-4 text-center text-sm leading-relaxed text-zinc-400 md:p-5">
                  None of your friends have logged {movie.title} yet. Be the first!
                </div>
              ) : (
                <div className="space-y-4">
                  {friendReviews.map((rev) => (
                    <ReviewCard key={rev.id} review={rev} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MovieDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const movieId = Number(resolvedParams.id);

  return (
    <Suspense
      fallback={
        <div className="space-y-6 pt-2">
          <div className="h-64 animate-pulse rounded-3xl bg-[#181A20]" />
          <div className="h-8 w-2/3 animate-pulse rounded-xl bg-[#181A20]" />
          <div className="h-24 animate-pulse rounded-2xl bg-[#181A20]" />
        </div>
      }
    >
      <MovieDetailContent movieId={movieId} />
    </Suspense>
  );
}
