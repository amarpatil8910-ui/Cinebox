"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, Reorder, useDragControls } from "framer-motion";
import {
  GripVertical,
  Heart,
  Loader2,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { searchAllMedia } from "@/lib/tmdb";
import { MoviePoster } from "@/components/MoviePoster";
import { MovieSummary } from "@/types/cinesay";
import { cn, getReleaseYear } from "@/lib/utils";

export function FavoritesModal() {
  const {
    isFavoritesModalOpen,
    closeFavoritesModal,
    favorites,
    reorderFavorites,
    showToast,
  } = useCinesay();

  // Local draft so remove/reorder/add only persist on Save
  const [selectedFavorites, setSelectedFavorites] =
    useState<MovieSummary[]>(favorites);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const dragControls = useDragControls();
  const [favSearch, setFavSearch] = useState("");
  const [favResults, setFavResults] = useState<MovieSummary[]>([]);
  const [favSearchLoading, setFavSearchLoading] = useState(false);

  const favoriteKey = (m: MovieSummary) =>
    `${m.media_type ?? "movie"}-${m.id}`;

  const handleReorder = (newKeys: string[]) => {
    const byKey = new Map(selectedFavorites.map((f) => [favoriteKey(f), f]));
    const reordered = newKeys
      .map((k) => byKey.get(k))
      .filter((m): m is MovieSummary => Boolean(m));
    setSelectedFavorites(reordered);
  };

  useEffect(() => {
    if (isFavoritesModalOpen) {
      queueMicrotask(() => {
        setSelectedFavorites(favorites);
        setFavSearch("");
        setFavResults([]);
      });
    }
    // Sync draft only when the modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFavoritesModalOpen]);

  // Same TMDB search helper used by MovieSearchPicker
  useEffect(() => {
    if (!favSearch.trim()) {
      queueMicrotask(() => {
        setFavResults([]);
        setFavSearchLoading(false);
      });
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (!cancelled) setFavSearchLoading(true);
      const data = await searchAllMedia(favSearch, "all");
      if (!cancelled) {
        setFavResults(data.slice(0, 10));
        setFavSearchLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [favSearch]);

  const isMovieSelected = (movie: MovieSummary) =>
    selectedFavorites.some(
      (m) =>
        m.id === movie.id &&
        (m.media_type ?? "movie") === (movie.media_type ?? "movie")
    );

  const handleAddFavorite = (movie: MovieSummary) => {
    if (isMovieSelected(movie)) return;
    setSelectedFavorites((prev) => [...prev, movie]);
    showToast("Added to Favorites", movie.title, "gold");
  };

  const handleRemoveFavorite = (movie: MovieSummary) => {
    setSelectedFavorites((prev) =>
      prev.filter(
        (m) =>
          !(
            m.id === movie.id &&
            (m.media_type ?? "movie") === (movie.media_type ?? "movie")
          )
      )
    );
  };

  const handleSave = async () => {
    await reorderFavorites(selectedFavorites);
    closeFavoritesModal();
  };

  return (
    <AnimatePresence>
      {isFavoritesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeFavoritesModal}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="relative z-10 w-[95vw] max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#181A20] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 fill-[#F5C518] text-[#F5C518]" />
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-[#F4F4F6]">
                    Edit Favorites ({selectedFavorites.length})
                  </h2>
                  <p className="text-xs text-zinc-400 md:text-sm">
                    Showcase your all-time favorite movies &amp; series on your profile.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeFavoritesModal}
                className="rounded-full bg-white/5 p-2 text-zinc-400 hover:bg-white/10 hover:text-[#F4F4F6]"
                aria-label="Close favorites editor"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Search/Add — shown first, straight below the header */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-zinc-300 md:text-sm">
                Add Movie or TV Series
              </span>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={favSearch}
                  autoFocus
                  onChange={(e) => setFavSearch(e.target.value)}
                  placeholder="Search any movie or series to favorite..."
                  className="w-full rounded-xl border border-white/10 bg-[#0F1014] py-2.5 pr-9 pl-10 text-sm text-[#F4F4F6] placeholder-zinc-500 focus:border-[#F5C518]/60 focus:outline-none md:text-[15px]"
                />
                {favSearch && (
                  <button
                    type="button"
                    onClick={() => setFavSearch("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F4F4F6]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {favSearch.trim() && (
                <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                  {favSearchLoading ? (
                    <div className="flex items-center justify-center py-6 text-sm text-zinc-400">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#F5C518]" />
                      Searching global movies &amp; series...
                    </div>
                  ) : favResults.length === 0 ? (
                    <p className="py-4 text-center text-sm text-zinc-400">
                      No titles matched &ldquo;{favSearch}&rdquo;.
                    </p>
                  ) : (
                    favResults.map((item) => {
                      const alreadySelected = isMovieSelected(item);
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
                          {alreadySelected ? (
                            <span className="shrink-0 rounded-lg bg-[#F5C518]/15 px-2.5 py-1 text-xs font-bold text-[#F5C518]">
                              Added ✓
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAddFavorite(item)}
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
              )}
            </div>

            {/* Rearrangeable Favorites List */}
            <div className="mt-5">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-300 md:text-sm">
                  Your Favorites ({selectedFavorites.length})
                </span>
                <span className="text-xs text-zinc-500">
                  Drag to reorder
                </span>
              </div>

              {selectedFavorites.length === 0 ? (
                <p className="py-4 text-center text-sm text-zinc-400">
                  No favorites selected yet. Search above to add your top picks!
                </p>
              ) : (
                <Reorder.Group
                  axis="y"
                  values={selectedFavorites.map(favoriteKey)}
                  onReorder={handleReorder}
                  className="space-y-2.5"
                >
                  {selectedFavorites.map((fav, idx) => {
                    const key = favoriteKey(fav);
                    const isDragging = draggingKey === key;
                    return (
                      <Reorder.Item
                        key={key}
                        value={key}
                        dragListener={false}
                        onDragStart={() => setDraggingKey(key)}
                        onDragEnd={() => setDraggingKey(null)}
                        whileDrag={{ scale: 1.02 }}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl border bg-[#0F1014]/80 p-3 transition-colors",
                          isDragging
                            ? "z-50 border-[#F5C518]/60 bg-[#1F222A] shadow-lg"
                            : "border-white/[0.06]"
                        )}
                      >
                        <span
                          onPointerDown={(e) => dragControls.start(e)}
                          className="touch-none cursor-grab text-zinc-500 active:cursor-grabbing"
                          aria-hidden="true"
                        >
                          <GripVertical className="h-5 w-5" />
                        </span>
                        <span className="w-5 shrink-0 text-center text-sm font-bold text-[#F5C518]">
                          {idx + 1}
                        </span>
                        <MoviePoster
                          movieId={fav.id}
                          title={fav.title}
                          posterPath={fav.poster_path}
                          releaseDate={fav.release_date}
                          size="w185"
                          compact
                          className="h-14 w-10 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold leading-snug text-white">
                            {fav.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                            <span
                              className={cn(
                                "rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase",
                                fav.media_type === "tv"
                                  ? "bg-[#7C5CFF]/25 text-[#C4B5FD]"
                                  : "bg-white/10 text-zinc-300"
                              )}
                            >
                              {fav.media_type === "tv" ? "TV" : "MOVIE"}
                            </span>
                            <span>{getReleaseYear(fav.release_date)}</span>
                            {fav.vote_average > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[#F5C518]">
                                <Star className="h-3 w-3 fill-[#F5C518]" />
                                {fav.vote_average.toFixed(1)}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveFavorite(fav)}
                          aria-label={`Remove ${fav.title} from favorites`}
                          className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </Reorder.Item>
                    );
                  })}
                </Reorder.Group>
              )}
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="mt-5 w-full rounded-2xl bg-[#F5C518] py-3 text-sm font-bold text-[#0F1014] shadow-[0_8px_24px_rgba(245,197,24,0.28)] transition-all hover:bg-[#ffd234]"
            >
              Save Favorites
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
