"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { MoviePoster } from "@/components/MoviePoster";
import { useCinesay } from "@/context/CinesayContext";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { getMediaHref } from "@/lib/utils";
import { MovieSummary, ReviewItem } from "@/types/cinesay";

type ListType = "favorites" | "watchlist";

function ProfilePosterListPageInner({ type }: { type: ListType }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, favorites, watchlist, reviews, openFavoritesModal } = useCinesay();

  const usernameParam = searchParams.get("username")?.trim() || null;
  const isOwn =
    !usernameParam ||
    usernameParam.toLowerCase() === currentUser.username.toLowerCase();

  const [remoteItems, setRemoteItems] = useState<MovieSummary[] | null>(null);

  // Viewing another user's public list (?username=...): load it from
  // Supabase instead of the signed-in user's own collections.
  useEffect(() => {
    if (isOwn || !usernameParam || !isSupabaseConfigured()) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    (async () => {
      const { data: profileRow } = await supabase
        .from("profiles")
        .select("*")
        .ilike("username", usernameParam)
        .maybeSingle();
      if (!profileRow || !active) return;

      if (type === "favorites") {
        setRemoteItems(
          Array.isArray(profileRow.favorites)
            ? (profileRow.favorites as MovieSummary[])
            : []
        );
      } else {
        const { data: wlRows } = await supabase
          .from("watchlist")
          .select("*")
          .eq("user_id", profileRow.id)
          .order("created_at", { ascending: false });
        if (!active) return;
        setRemoteItems(
          (wlRows || []).map((w) => ({
            id: w.tmdb_movie_id,
            title: w.movie_title,
            poster_path: w.movie_poster_path,
            backdrop_path: w.movie_backdrop_path,
            release_date: w.movie_release_date || "",
            vote_average: Number(w.movie_vote_average || 0),
            overview: w.movie_overview || "",
          }))
        );
      }
    })();

    return () => {
      active = false;
    };
  }, [isOwn, usernameParam, type]);

  // Recent Watches: user's logged/rated films, deduplicated by movie ID,
  // most recently logged/rated first.
  const recentWatches = React.useMemo(() => {
    const byMovie = new Map<number, ReviewItem>();
    for (const r of reviews) {
      if (r.userId === currentUser.id && !byMovie.has(r.movie.id)) {
        byMovie.set(r.movie.id, r);
      }
    }
    return [...byMovie.values()].map((r) => r.movie);
  }, [reviews, currentUser.id]);

  const ownItems =
    type === "favorites"
      ? favorites
      : type === "watchlist"
      ? recentWatches
      : watchlist;

  const items = isOwn ? ownItems : remoteItems ?? [];
  const title =
    type === "favorites"
      ? `Favorites (${items.length})`
      : `Recent Watches (${items.length})`;

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else if (isOwn) {
      router.push("/profile?tab=watchlist");
    } else if (usernameParam) {
      router.push(`/user/${usernameParam}`);
    } else {
      router.push("/profile?tab=watchlist");
    }
  };

  return (
    <div className="pb-24">
      {/* Sticky top navigation header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0F1014]/95 backdrop-blur-md">
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3 md:px-6">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#181A20] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:text-white md:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <h1 className="truncate text-center text-base font-bold text-zinc-100 md:text-lg">
            {title}
          </h1>
          {isOwn ? (
            type === "favorites" ? (
              <button
                type="button"
                onClick={openFavoritesModal}
                className="rounded-full bg-[#F5C518] px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-[#0F1014] shadow-sm transition-colors hover:bg-[#ffd234] md:text-sm"
              >
                + Edit Favorites
              </button>
            ) : (
              <span className="w-[72px] md:w-[96px]" aria-hidden="true" />
            )
          ) : (
            <span className="w-[72px] md:w-[96px]" aria-hidden="true" />
          )}
        </div>
      </header>

      <main className="px-4 pt-4 md:px-6">
        {items.length === 0 ? (
          <div className="cinesay-card p-8 text-center text-sm text-zinc-400">
            {type === "favorites"
              ? "No favorites yet."
              : "No recent watches yet."}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:gap-3 md:gap-4">
            {items.map((item) => (
              <Link
                key={`${item.media_type ?? "movie"}-${item.id}`}
                href={getMediaHref(item)}
                className="block"
              >
                <MoviePoster
                  movieId={item.id}
                  title={item.title}
                  posterPath={item.poster_path}
                  releaseDate={item.release_date}
                  size="w500"
                  className="aspect-[2/3] w-full rounded-md border border-white/10 bg-[#181A20]"
                />
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export function ProfilePosterListPage({ type }: { type: ListType }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0F1014]" />}>
      <ProfilePosterListPageInner type={type} />
    </Suspense>
  );
}
