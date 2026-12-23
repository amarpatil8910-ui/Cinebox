"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Plus, Search, X } from "lucide-react";
import { MoviePoster } from "@/components/MoviePoster";
import { useCinesay } from "@/context/CinesayContext";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { searchAllMedia } from "@/lib/tmdb";
import { getMediaHref, getReleaseYear } from "@/lib/utils";
import { MovieList, MovieSummary } from "@/types/cinesay";

export function CustomListPage() {
  const router = useRouter();
  const params = useParams<{ listId: string }>();
  const listId = params?.listId ? decodeURIComponent(params.listId) : "";
  const { currentUser, lists, updateListMovies, updateListTitle } = useCinesay();

  const ownList = lists.find((l) => l.id === listId) ?? null;

  const [remoteList, setRemoteList] = useState<MovieList | null>(null);
  const [remoteChecked, setRemoteChecked] = useState(false);
  const [remoteIsOwn, setRemoteIsOwn] = useState(false);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const [currentMovies, setCurrentMovies] = useState<MovieSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MovieSummary[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [addedFilmKeys, setAddedFilmKeys] = useState<string[]>([]);
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Fallback for shared/other users' lists: load the row from Supabase.
  useEffect(() => {
    if (ownList || !listId) return;
    if (!isSupabaseConfigured()) {
      queueMicrotask(() => setRemoteChecked(true));
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      queueMicrotask(() => setRemoteChecked(true));
      return;
    }

    let active = true;
    (async () => {
      const { data: row } = await supabase
        .from("custom_lists")
        .select("*")
        .eq("id", listId)
        .maybeSingle();
      if (!active) return;
      if (!row) {
        setRemoteChecked(true);
        return;
      }

      setRemoteList({
        id: row.id,
        userId: row.user_id,
        title: row.title || "Untitled list",
        description: row.description || "",
        isRanked: Boolean(row.is_ranked),
        movies: Array.isArray(row.movies)
          ? (row.movies as MovieSummary[])
          : [],
        createdAt: row.created_at || "",
      });

      if (row.user_id === currentUser.id) {
        setRemoteIsOwn(true);
      } else {
        const { data: ownerRow } = await supabase
          .from("profiles")
          .select("username")
          .eq("id", row.user_id)
          .maybeSingle();
        if (!active) return;
        setRemoteIsOwn(
          !!ownerRow?.username &&
            ownerRow.username.toLowerCase() ===
              currentUser.username.toLowerCase()
        );
      }
      setRemoteChecked(true);
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listId, ownList]);

  const list = ownList ?? remoteList;
  const isOwn = !!ownList || remoteIsOwn;

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/profile?tab=lists");
    }
  };

  const filmKey = useCallback(
    (m: MovieSummary) => `${m.media_type ?? "movie"}-${m.id}`,
    []
  );

  const openEditModal = () => {
    if (!list) return;
    setEditedTitle(list.title);
    setCurrentMovies(list.movies);
    setSearchQuery("");
    setSearchResults([]);
    setAddedFilmKeys([]);
    setIsModalOpen(true);
  };

  const closeEditModal = () => {
    setIsModalOpen(false);
  };

  const handleAddFilm = async (item: MovieSummary) => {
    const key = filmKey(item);
    if (
      currentMovies.some((c) => filmKey(c) === key) ||
      addedFilmKeys.includes(key)
    )
      return;

    const next = [...currentMovies, item];
    setCurrentMovies(next);
    setAddedFilmKeys((prev) => [...prev, key]);

    const finalMovies = next;
    if (ownList) {
      await updateListMovies(listId, finalMovies);
    } else {
      setRemoteList((prev) => (prev ? { ...prev, movies: finalMovies } : prev));
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase
          .from("custom_lists")
          .update({ movies: finalMovies })
          .eq("id", listId);
      }
    }
  };

  const handleRemoveFilm = async (item: MovieSummary) => {
    const key = filmKey(item);
    const next = currentMovies.filter((c) => filmKey(c) !== key);
    setCurrentMovies(next);
    setAddedFilmKeys((prev) => prev.filter((k) => k !== key));

    if (ownList) {
      await updateListMovies(listId, next);
    } else {
      setRemoteList((prev) => (prev ? { ...prev, movies: next } : prev));
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase
          .from("custom_lists")
          .update({ movies: next })
          .eq("id", listId);
      }
    }
  };

  const handleSaveChanges = async () => {
    if (!list) return;
    const trimmed = editedTitle.trim();
    if (trimmed && trimmed !== list.title) {
      if (ownList) {
        await updateListTitle(listId, trimmed);
      } else {
        setRemoteList((prev) => (prev ? { ...prev, title: trimmed } : prev));
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          await supabase
            .from("custom_lists")
            .update({ title: trimmed })
            .eq("id", listId);
        }
      }
    }
    closeEditModal();
  };

  // Debounced TMDB search (~300ms)
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        setSearchLoading(false);
        return;
      }
      setSearchLoading(true);
      try {
        const data = await searchAllMedia(searchQuery, "all");
        if (!cancelled) {
          setSearchResults(data.slice(0, 20));
          setSearchLoading(false);
        }
      } catch {
        if (!cancelled) {
          setSearchResults([]);
          setSearchLoading(false);
        }
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  if (!list && !remoteChecked) {
    return <div className="min-h-screen bg-[#0F1014]" />;
  }

  const title = list ? `${list.title} (${list.movies.length})` : "List not found";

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
          <h1 className="text-center text-base font-bold text-zinc-100 md:text-lg">
            {title}
          </h1>
          {isOwn && list ? (
            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#181A20] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:text-white md:text-sm"
            >
              Edit
            </button>
          ) : (
            <span className="w-[72px] md:w-[96px]" aria-hidden="true" />
          )}
        </div>
      </header>

      <main className="px-4 pt-4 md:px-6">
        {!list ? (
          <div className="cinesay-card p-8 text-center text-sm text-zinc-400">
            This list could not be found.
          </div>
        ) : list.movies.length === 0 ? (
          <div className="cinesay-card p-8 text-center">
            <p className="text-sm text-zinc-400">No films in this list yet.</p>
            {isOwn && (
              <Link
                href="/explore"
                className="mt-4 inline-flex rounded-full bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0F1014] md:text-sm"
              >
                + Add films
              </Link>
            )}
          </div>
        ) : (
          <>
            {list.description && (
              <p className="mb-3 px-1 text-sm leading-relaxed text-zinc-400">
                {list.description}
              </p>
            )}
            <div className="grid grid-cols-4 gap-2 sm:gap-3 md:gap-4">
              {list.movies.map((item) => (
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
          </>
        )}
      </main>

      {/* Edit List Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeEditModal}
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm"
            />

            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Edit List"
                className="relative z-10 w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#181A20] p-6 shadow-2xl"
              >
                {/* Modal Header */}
                <div className="mb-6 flex items-center justify-between border-b border-white/[0.08] pb-4">
                  <h2 className="text-lg font-bold tracking-tight text-[#F4F4F6]">
                    Edit List
                  </h2>
                  <button
                    type="button"
                    onClick={closeEditModal}
                    className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6]"
                    aria-label="Close edit list"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Section 2 — Add Films */}
                <div className="mb-6">
                  <label className="mb-2 block text-xs font-semibold text-zinc-300 uppercase tracking-wider md:text-sm">
                    Add Films
                  </label>
                  <div className="relative mb-3">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search movies or TV shows to add..."
                      className="w-full rounded-xl border border-white/10 bg-[#0F1014] pl-10 pr-4 py-2.5 text-sm text-[#F4F4F6] placeholder-zinc-500 focus:border-[#F5C518]/60 focus:outline-none md:text-[15px]"
                    />
                  </div>

                  {searchLoading ? (
                    <div className="flex items-center justify-center py-4 text-sm text-zinc-400">
                      <Search className="mr-2 h-4 w-4 animate-spin text-[#F5C518]" />
                      Searching…
                    </div>
                  ) : searchResults.length === 0 ? (
                    <p className="py-4 text-center text-sm text-zinc-400">
                      {searchQuery
                        ? `No titles matched "${searchQuery}".`
                        : "Search to add films."}
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {searchResults.map((item) => {
                        const key = filmKey(item);
                        const alreadyAdded =
                          currentMovies.some((c) => filmKey(c) === key) ||
                          addedFilmKeys.includes(key);
                        return (
                          <div
                            key={key}
                            className="flex items-center gap-3 rounded-xl border border-transparent bg-[#0F1014]/60 p-2.5 text-left transition-colors hover:border-white/10 hover:bg-[#0F1014]"
                          >
                            <MoviePoster
                              movieId={item.id}
                              title={item.title}
                              posterPath={item.poster_path}
                              releaseDate={item.release_date}
                              size="w185"
                              compact
                              className="h-12 w-9 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-white">
                                {item.title}
                              </p>
                              <p className="text-xs text-zinc-400">
                                {getReleaseYear(item.release_date)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                alreadyAdded
                                  ? handleRemoveFilm(item)
                                  : handleAddFilm(item)
                              }
                              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                                alreadyAdded
                                  ? "bg-[#F5C518] text-[#0F1014]"
                                  : "bg-[#F5C518]/20 text-[#F5C518] hover:bg-[#F5C518]"
                              }`}
                              aria-label={alreadyAdded ? "Remove" : `Add ${item.title}`}
                            >
                              {alreadyAdded ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Plus className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Section 1 — List Name */}
                <div className="mb-6">
                  <label className="mb-2 block text-xs font-semibold text-zinc-300 uppercase tracking-wider md:text-sm">
                    List Name
                  </label>
                  <input
                    type="text"
                    ref={titleInputRef}
                    autoFocus
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2.5 text-base text-white placeholder-zinc-400 focus:border-[#F5C518]/60 focus:outline-none"
                  />
                </div>

                {/* Section 3 — Current Films */}
                <div className="mb-6">
                  <div className="mb-3 flex items-center justify-between">
                    <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider md:text-sm">
                      Current Films ({currentMovies.length})
                    </label>
                  </div>
                  {currentMovies.length === 0 ? (
                    <p className="py-4 text-center text-sm text-zinc-400">
                      No films in this list yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {currentMovies.map((item) => (
                        <div
                          key={filmKey(item)}
                          className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0F1014] p-2.5"
                        >
                          <MoviePoster
                            movieId={item.id}
                            title={item.title}
                            posterPath={item.poster_path}
                            releaseDate={item.release_date}
                            size="w185"
                            compact
                            className="h-12 w-9 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-white">
                              {item.title}
                            </p>
                            <p className="text-xs text-zinc-400">
                              {getReleaseYear(item.release_date)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFilm(item)}
                            className="p-1 text-zinc-400 hover:text-rose-400 transition-colors"
                            aria-label={`Remove ${item.title}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
                  <button
                    type="button"
                    onClick={closeEditModal}
                    className="rounded-2xl border border-white/10 bg-[#0F1014] px-5 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveChanges}
                    className="rounded-2xl bg-[#F5C518] px-6 py-2.5 text-sm font-bold text-[#0F1014] shadow-[0_6px_20px_rgba(245,197,24,0.28)] transition-all hover:bg-[#ffd234]"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
