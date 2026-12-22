"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlignLeft, ChevronRight, Heart } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { MoviePoster } from "@/components/MoviePoster";
import { StarRatingDisplay } from "@/components/StarRating";
import { UserAvatar } from "@/components/UserAvatar";
import { ReviewsFeed } from "@/components/ReviewsFeed";
import { cn, getMediaHref, getUserHref } from "@/lib/utils";
import { getTrendingAll } from "@/lib/tmdb";
import { MovieSummary } from "@/types/cinesay";

type HomeTab = "Films" | "Reviews";

export default function HomePage() {
  const { currentUser, friends, reviews } = useCinesay();
  const [activeTab, setActiveTab] = useState<HomeTab>("Films");
  const [popularMovies, setPopularMovies] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getTrendingAll("all").then((movies) => {
      if (!cancelled) {
        setPopularMovies(movies.slice(0, 12));
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const followedIds = useMemo(() => {
    const ids = new Set<string>();
    friends.forEach((f) => {
      if (f.isFollowing) ids.add(f.id);
    });
    return ids;
  }, [friends]);

  const friendActivity = useMemo(() => {
    return reviews
      .filter((r) => followedIds.has(r.userId))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [reviews, followedIds]);

  return (
    <div className="min-h-screen bg-[#0F1014]">
      <div className="px-4 py-3">
        {/* Centered brand header */}
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-lg font-bold text-white tracking-tight">
            Cinesay
          </h1>

          {/* 2-chip segmented switcher */}
          <div
            role="group"
            aria-label="Home feed"
            className="grid grid-cols-2 gap-1 w-full max-w-md bg-[#181A20] p-1 rounded-xl border border-white/[0.07]"
          >
            <button
              type="button"
              onClick={() => setActiveTab("Films")}
              aria-pressed={activeTab === "Films"}
              className={cn(
                "w-full py-2 px-3 rounded-lg text-sm font-semibold text-center transition-colors",
                activeTab === "Films"
                  ? "bg-[#F5C518] text-black"
                  : "text-zinc-400 hover:text-white"
              )}
            >
              Films
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("Reviews")}
              aria-pressed={activeTab === "Reviews"}
              className={cn(
                "w-full py-2 px-3 rounded-lg text-sm font-semibold text-center transition-colors",
                activeTab === "Reviews"
                  ? "bg-[#F5C518] text-black"
                  : "text-zinc-400 hover:text-white"
              )}
            >
              Reviews
            </button>
          </div>
        </div>

        {activeTab === "Films" ? (
          <div className="mt-4 space-y-8">
            {/* Popular this week */}
            <section>
              <div className="flex items-center justify-between px-1 mb-3">
                <h2 className="text-base font-bold text-white">
                  Popular this week
                </h2>
                <Link
                  href="/explore"
                  className="flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-[#F5C518]"
                >
                  See all <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="overflow-x-auto flex gap-2.5 px-4 pb-2">
                {loading ? (
                  <div className="flex gap-2.5 px-4">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className="w-[29vw] sm:w-[140px] md:w-[155px] aspect-[2/3] rounded-lg bg-[#181A20] border border-white/[0.04] shrink-0 animate-pulse"
                      />
                    ))}
                  </div>
                ) : popularMovies.length > 0 ? (
                  popularMovies.map((movie) => (
                    <Link
                      key={movie.id}
                      href={getMediaHref(movie)}
                      className="shrink-0 group relative"
                    >
                      <MoviePoster
                        movieId={movie.id}
                        title={movie.title}
                        posterPath={movie.poster_path}
                        releaseDate={movie.release_date}
                        size="w342"
                        compact
                        className={cn(
                          "aspect-[2/3] w-[29vw] sm:w-[140px] md:w-[155px] rounded-lg overflow-hidden shrink-0 border border-white/[0.06]",
                          "group-hover:scale-[1.03] transition-transform duration-200"
                        )}
                      />
                    </Link>
                  ))
                ) : (
                  <div className="flex gap-2.5 px-4">
                    <div className="w-[29vw] sm:w-[140px] md:w-[155px] aspect-[2/3] rounded-lg flex items-center justify-center bg-[#181A20] border border-white/[0.04] shrink-0">
                      <AlignLeft className="h-6 w-6 text-zinc-600" />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* New from friends */}
            <section>
              <div className="flex items-center justify-between px-1 mb-3">
                <h2 className="text-base font-bold text-white">
                  New from friends
                </h2>
                <Link
                  href="/reviews"
                  className="flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-[#F5C518]"
                >
                  See all <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="overflow-x-auto flex gap-2.5 px-4 pb-4">
                {friendActivity.length > 0 ? (
                  friendActivity.slice(0, 10).map((review) => (
                    <div
                      key={review.id}
                      className="shrink-0 w-[38vw] sm:w-[155px] md:w-[170px]"
                    >
                      <Link
                        href={getMediaHref(review.movie)}
                        className="block"
                      >
                        <MoviePoster
                          movieId={review.movie.id}
                          title={review.movie.title}
                          posterPath={review.movie.poster_path}
                          releaseDate={review.movie.release_date}
                          size="w342"
                          compact
                          className="aspect-[2/3] w-full rounded-lg overflow-hidden shrink-0 border border-white/[0.06] group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      </Link>
                      <div className="mt-1.5 px-0.5">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Link
                            href={getUserHref(
                              review.user.username,
                              currentUser.username
                            )}
                            className="shrink-0"
                          >
                            <UserAvatar
                              src={review.user.avatarUrl}
                              name={review.user.displayName}
                              size="xs"
                              className="w-6 h-6"
                            />
                          </Link>
                          <p className="truncate text-xs text-zinc-300 min-w-0">
                            {review.user.displayName}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <StarRatingDisplay
                            rating={review.rating}
                            size="sm"
                            className="text-[#F5C518]"
                          />
                          {review.reviewText.trim().length > 0 ? (
                            <AlignLeft className="h-3 w-3 text-zinc-400" />
                          ) : review.isLiked ? (
                            <Heart className="h-3 w-3 text-rose-400" />
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex gap-2.5 px-4">
                    <div className="w-[38vw] sm:w-[155px] md:w-[170px] aspect-[2/3] rounded-lg flex items-center justify-center bg-[#181A20] border border-white/[0.04] shrink-0">
                      <AlignLeft className="h-6 w-6 text-zinc-600" />
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : (
          <ReviewsFeed />
        )}
      </div>
    </div>
  );
}
