"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  BookmarkX,
  Check,
  Heart,
  Loader2,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { useCinebox } from "@/context/CineboxContext";
import { getTrendingAll, searchAllMedia } from "@/lib/tmdb";
import { MovieList, MovieSummary, ReviewItem } from "@/types/cinebox";
import { MoviePoster } from "@/components/MoviePoster";
import { StarRatingDisplay } from "@/components/StarRating";
import { ReviewCard } from "@/components/ReviewCard";
import { cn, getMediaHref, getReleaseYear } from "@/lib/utils";

export type ProfileModalSection =
  | { type: "favorites" }
  | { type: "watchlist" }
  | { type: "lists"; focusListId?: string }
  | { type: "diary" }
  | { type: "reviews" }
  | null;

interface ProfileViewAllModalProps {
  section: ProfileModalSection;
  onClose: () => void;
  favorites: MovieSummary[];
  watchlist: MovieSummary[];
  lists: MovieList[];
  diaryEntries: ReviewItem[];
  writtenReviews: ReviewItem[];
  onToggleFavorite?: (item: MovieSummary) => Promise<void>;
  onToggleWatchlist: (item: MovieSummary) => void;
  isInOwnWatchlist?: (movieId: number) => boolean;
  onOpenEditFavorites?: () => void;
  onOpenCreateList?: () => void;
  readOnly?: boolean;
  hideWatchlistButton?: boolean;
}

export function ProfileViewAllModal({
  section,
  onClose,
  favorites,
  watchlist,
  lists,
  diaryEntries,
  writtenReviews,
  onToggleFavorite,
  onToggleWatchlist,
  isInOwnWatchlist,
  onOpenEditFavorites,
  onOpenCreateList,
  readOnly = false,
  hideWatchlistButton = false,
}: ProfileViewAllModalProps) {
  const [search, setSearch] = useState("");
  const [mediaFilter, setMediaFilter] = useState<"all" | "movie" | "tv">("all");
  const [addFilmsOpen, setAddFilmsOpen] = useState(false);
  const [addSearch, setAddSearch] = useState("");
  const [addResults, setAddResults] = useState<MovieSummary[]>([]);
  const [addLoading, setAddLoading] = useState(false);
  const { updateListMovies } = useCinebox();

  // Reset the "+ Add Films" panel whenever a different section/list opens
  useEffect(() => {
    queueMicrotask(() => {
      setAddFilmsOpen(false);
      setAddSearch("");
    });
  }, [section]);

  // Same TMDB search/trending helper used by MovieSearchPicker (+ New List)
  useEffect(() => {
    if (!addFilmsOpen) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (!cancelled) setAddLoading(true);
      const data = addSearch.trim()
        ? await searchAllMedia(addSearch, "all")
        : await getTrendingAll("all");
      if (!cancelled) {
        setAddResults(data.slice(0, 14));
        setAddLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [addFilmsOpen, addSearch]);

  const isMovieInList = (list: MovieList, movie: MovieSummary) =>
    list.movies.some(
      (m) =>
        m.id === movie.id &&
        (m.media_type ?? "movie") === (movie.media_type ?? "movie")
    );

  const handleAddFilm = (list: MovieList, movie: MovieSummary) => {
    if (isMovieInList(list, movie)) return;
    void updateListMovies(list.id, [...list.movies, movie]);
  };

  const handleRemoveFilm = (list: MovieList, movie: MovieSummary) => {
    void updateListMovies(
      list.id,
      list.movies.filter(
        (m) =>
          !(
            m.id === movie.id &&
            (m.media_type ?? "movie") === (movie.media_type ?? "movie")
          )
      )
    );
  };

  const query = search.trim().toLowerCase();

  const filteredMedia = useMemo(() => {
    const source =
      section?.type === "favorites"
        ? favorites
        : section?.type === "watchlist"
        ? watchlist
        : [];
    return source.filter((item) => {
      const matchesMedia =
        mediaFilter === "all" || (item.media_type ?? "movie") === mediaFilter;
      const matchesQuery =
        !query ||
        item.title.toLowerCase().includes(query) ||
        getReleaseYear(item.release_date).includes(query);
      return matchesMedia && matchesQuery;
    });
  }, [section, favorites, watchlist, mediaFilter, query]);

  const filteredLists = useMemo(() => {
    if (section?.type !== "lists") return [];
    const base = section.focusListId
      ? lists.filter((l) => l.id === section.focusListId)
      : lists;
    if (!query) return base;
    return base.filter(
      (l) =>
        l.title.toLowerCase().includes(query) ||
        l.description.toLowerCase().includes(query) ||
        l.movies.some((m) => m.title.toLowerCase().includes(query))
    );
  }, [section, lists, query]);

  const filteredDiary = useMemo(() => {
    if (section?.type !== "diary") return [];
    if (!query) return diaryEntries;
    return diaryEntries.filter(
      (r) =>
        r.movie.title.toLowerCase().includes(query) ||
        r.watchedDate.includes(query)
    );
  }, [section, diaryEntries, query]);

  const filteredReviews = useMemo(() => {
    if (section?.type !== "reviews") return [];
    if (!query) return writtenReviews;
    return writtenReviews.filter(
      (r) =>
        r.movie.title.toLowerCase().includes(query) ||
        r.reviewText.toLowerCase().includes(query)
    );
  }, [section, writtenReviews, query]);

  const focusedListId =
    section?.type === "lists" ? section.focusListId : undefined;

  if (!section) return null;

  const headerTitle =
    section.type === "favorites"
      ? `All Favorites (${favorites.length})`
      : section.type === "watchlist"
      ? `Personal Watchlist (${watchlist.length})`
      : section.type === "lists"
      ? section.focusListId
        ? filteredLists[0]?.title || "List Details"
        : `All Custom Lists (${lists.length})`
      : section.type === "diary"
      ? `Full Film Diary (${diaryEntries.length})`
      : `All Written Reviews (${writtenReviews.length})`;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm"
        />

        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          className="relative z-10 flex w-[95vw] max-w-lg max-h-[88vh] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#181A20] shadow-2xl"
        >
          {/* Sticky Modal Header */}
          <div className="border-b border-white/[0.06] p-5 pb-4">
            <div className="mb-3.5 flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold tracking-tight text-[#F4F4F6]">
                {headerTitle}
              </h2>
              <div className="flex items-center gap-2">
                {!readOnly && section.type === "favorites" && onOpenEditFavorites && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenEditFavorites();
                    }}
                    className="rounded-full bg-[#F5C518] px-3 py-1.5 text-xs font-bold text-[#0F1014]"
                  >
                    + Edit Favorites
                  </button>
                )}
                {!readOnly &&
                  section.type === "lists" &&
                  !section.focusListId &&
                  onOpenCreateList && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCreateList();
                      }}
                      className="rounded-full bg-[#F5C518] px-3 py-1.5 text-xs font-bold text-[#0F1014]"
                    >
                      + New List
                    </button>
                  )}
                {!readOnly && section.type === "lists" && section.focusListId && (
                  <button
                    type="button"
                    onClick={() => setAddFilmsOpen((p) => !p)}
                    className="bg-[#F5C518] hover:bg-[#e5b714] text-black text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5"
                  >
                    + Add Films
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Search + Optional Media Filter */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter by title, year, or keyword..."
                  className="w-full rounded-xl border border-white/10 bg-[#0F1014] py-2 pr-8 pl-10 text-sm text-white placeholder-zinc-400 focus:border-[#F5C518]/60 focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-zinc-400"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {(section.type === "favorites" || section.type === "watchlist") && (
                <div className="flex gap-1.5">
                  {(
                    [
                      { key: "all", label: "All" },
                      { key: "movie", label: "Movies" },
                      { key: "tv", label: "Series" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setMediaFilter(f.key)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors md:text-sm",
                        mediaFilter === f.key
                          ? "bg-[#F5C518] text-[#0F1014]"
                          : "border border-white/10 bg-[#181A20] text-zinc-400 hover:text-white"
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-5">
            {(section.type === "favorites" || section.type === "watchlist") &&
              (filteredMedia.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-400">
                  No matching titles found.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                  {filteredMedia.map((item) => (
                    <div
                      key={`${item.media_type ?? "movie"}-${item.id}`}
                      className="group relative rounded-2xl border border-white/[0.06] bg-[#0F1014]/70 p-2.5"
                    >
                      <Link
                        href={getMediaHref(item)}
                        onClick={onClose}
                        className="block"
                      >
                        <MoviePoster
                          movieId={item.id}
                          title={item.title}
                          posterPath={item.poster_path}
                          releaseDate={item.release_date}
                          size="w342"
                          compact
                          className="aspect-[2/3] w-full"
                        />
                      </Link>
                      {item.media_type === "tv" && (
                        <span className="pointer-events-none absolute top-3.5 left-3.5 rounded bg-[#7C5CFF]/90 px-1.5 py-0.5 text-xs font-bold text-white uppercase">
                          SERIES
                        </span>
                      )}
                      {!hideWatchlistButton && (
                        <>
                          {readOnly ? (
                            <button
                              type="button"
                              onClick={() => onToggleWatchlist(item)}
                              title={
                                isInOwnWatchlist?.(item.id)
                                  ? "In your Watchlist"
                                  : "Add to your Watchlist"
                              }
                              className={cn(
                                "absolute top-3.5 right-3.5 flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-md transition-colors",
                                isInOwnWatchlist?.(item.id)
                                  ? "bg-[#F5C518] text-[#0F1014]"
                                  : "bg-black/75 text-[#F4F4F6] hover:bg-[#F5C518] hover:text-[#0F1014]"
                              )}
                            >
                              {isInOwnWatchlist?.(item.id) ? (
                                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                              ) : (
                                <Bookmark className="h-3.5 w-3.5" />
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                section.type === "favorites"
                                  ? onToggleFavorite?.(item)
                                  : onToggleWatchlist(item)
                              }
                              title={
                                section.type === "favorites"
                                  ? "Remove from Favorites"
                                  : "Remove from Watchlist"
                              }
                              className="absolute top-3.5 right-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-[#F4F4F6] backdrop-blur-md transition-colors hover:bg-rose-600"
                            >
                              {section.type === "favorites" ? (
                                <Heart className="h-3.5 w-3.5 fill-[#F5C518] text-[#F5C518]" />
                              ) : (
                                <BookmarkX className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </>
                      )}
                      <Link
                        href={getMediaHref(item)}
                        onClick={onClose}
                        className="mt-2 block px-0.5"
                      >
                        <p className="line-clamp-2 text-sm font-bold leading-snug text-white md:text-base">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-300">
                          {getReleaseYear(item.release_date)}
                        </p>
                      </Link>
                    </div>
                  ))}
                </div>
              ))}

            {section.type === "lists" &&
              (filteredLists.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-400">
                  No lists matched your filter.
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredLists.map((list) => (
                    <div
                      key={list.id}
                      className="rounded-2xl border border-white/[0.06] bg-[#0F1014]/75 p-4 md:p-5"
                    >
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-white md:text-lg">
                              {list.title}
                            </h3>
                            {list.isRanked && (
                              <span className="rounded-full bg-[#F5C518]/15 px-2.5 py-0.5 text-xs font-semibold text-[#F5C518]">
                                Ranked
                              </span>
                            )}
                          </div>
                          {list.description && (
                            <p className="mt-1 text-base leading-relaxed text-zinc-300">
                              {list.description}
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-zinc-300 md:text-sm">
                          {list.movies.length} titles
                        </span>
                      </div>

                      {!readOnly && focusedListId && addFilmsOpen && (
                        <div className="mb-4 space-y-2">
                          <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                            <input
                              type="text"
                              value={addSearch}
                              autoFocus
                              onChange={(e) => setAddSearch(e.target.value)}
                              placeholder="Search movies to add to this list..."
                              className="w-full rounded-xl border border-white/10 bg-[#0F1014] py-2.5 pr-9 pl-10 text-sm text-[#F4F4F6] placeholder-zinc-500 focus:border-[#F5C518]/60 focus:outline-none"
                            />
                            {addSearch && (
                              <button
                                type="button"
                                onClick={() => setAddSearch("")}
                                aria-label="Clear search"
                                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F4F4F6]"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                            {addLoading ? (
                              <div className="flex items-center justify-center py-6 text-sm text-zinc-400">
                                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#F5C518]" />
                                Searching global movies &amp; series...
                              </div>
                            ) : addResults.length === 0 ? (
                              <p className="py-4 text-center text-sm text-zinc-400">
                                No titles matched &ldquo;{addSearch}&rdquo;.
                              </p>
                            ) : (
                              addResults.map((item) => {
                                const inList = isMovieInList(list, item);
                                return (
                                  <div
                                    key={`${item.media_type ?? "movie"}-${item.id}`}
                                    className="flex items-center gap-3 rounded-xl bg-[#0F1014]/60 p-2.5"
                                  >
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
                                      <p className="truncate text-sm font-semibold leading-snug text-white">
                                        {item.title}
                                      </p>
                                      <p className="text-xs text-zinc-400">
                                        {getReleaseYear(item.release_date)}
                                      </p>
                                    </div>
                                    {inList ? (
                                      <span className="shrink-0 rounded-lg bg-[#F5C518]/15 px-2.5 py-1 text-xs font-bold text-[#F5C518]">
                                        Added ✓
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleAddFilm(list, item)}
                                        className="shrink-0 rounded-lg bg-[#F5C518] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#e5b714]"
                                      >
                                        + Add
                                      </button>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                        {list.movies.map((m, idx) => (
                          <div
                            key={`${m.media_type ?? "movie"}-${m.id}`}
                            className="group relative"
                          >
                            <Link
                              href={getMediaHref(m)}
                              onClick={onClose}
                              className="relative block"
                            >
                              <MoviePoster
                                movieId={m.id}
                                title={m.title}
                                posterPath={m.poster_path}
                                releaseDate={m.release_date}
                                size="w185"
                                compact
                                className="aspect-[2/3] w-full"
                              />
                              {list.isRanked && (
                                <span className="absolute top-1 left-1 flex h-5 w-5 items-center justify-center rounded-md bg-black/80 text-xs font-bold text-[#F5C518]">
                                  {idx + 1}
                                </span>
                              )}
                              <p className="mt-1.5 line-clamp-1 text-xs font-medium text-white">
                                {m.title}
                              </p>
                            </Link>
                            {!readOnly && focusedListId && (
                              <button
                                type="button"
                                aria-label={`Remove ${m.title} from this list`}
                                title="Remove from list"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleRemoveFilm(list, m);
                                }}
                                className="absolute top-1 right-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/80 text-white opacity-0 transition-opacity hover:bg-rose-600 group-hover:opacity-100"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}

            {section.type === "diary" &&
              (filteredDiary.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-400">
                  No diary logs matched your search.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1014]/75">
                  {filteredDiary.map((entry) => (
                    <Link
                      key={entry.id}
                      href={getMediaHref(entry.movie)}
                      onClick={onClose}
                      className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-white/[0.03]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <MoviePoster
                          movieId={entry.movie.id}
                          title={entry.movie.title}
                          posterPath={entry.movie.poster_path}
                          releaseDate={entry.movie.release_date}
                          size="w185"
                          compact
                          className="h-12 w-8 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-base font-bold text-white md:text-lg">
                            {entry.movie.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-300 md:text-sm">
                            <span>{entry.watchedDate}</span>
                            {entry.isRewatch && (
                              <span className="inline-flex items-center gap-1 text-[#7C5CFF]">
                                <RotateCcw className="h-3 w-3" /> Rewatch
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <StarRatingDisplay rating={entry.rating} size="sm" />
                    </Link>
                  ))}
                </div>
              ))}

            {section.type === "reviews" &&
              (filteredReviews.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-400">
                  No reviews matched your search.
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredReviews.map((rev) => (
                    <ReviewCard key={rev.id} review={rev} />
                  ))}
                </div>
              ))}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
