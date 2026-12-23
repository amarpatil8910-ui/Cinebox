"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Pencil, X } from "lucide-react";
import { MoviePoster } from "@/components/MoviePoster";
import { useCinesay } from "@/context/CinesayContext";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { getMediaHref } from "@/lib/utils";
import { MovieList, MovieSummary } from "@/types/cinesay";

export function CustomListPage() {
  const router = useRouter();
  const params = useParams<{ listId: string }>();
  const listId = params?.listId ? decodeURIComponent(params.listId) : "";
  const { currentUser, lists, updateListMovies, updateListTitle } = useCinesay();

  const ownList = lists.find((l) => l.id === listId) ?? null;

  const [remoteList, setRemoteList] = useState<MovieList | null>(null);
  const [remoteChecked, setRemoteChecked] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingTitle, setEditingTitle] = useState("");
  const [remoteIsOwn, setRemoteIsOwn] = useState(false);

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

  const startEditing = () => {
    if (!list) return;
    setEditingTitle(list.title);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditingTitle("");
  };

  const saveEditing = async () => {
    if (!list) return;
    const trimmed = editingTitle.trim();
    if (trimmed && trimmed !== list.title) {
      if (ownList) {
        await updateListTitle(list.id, trimmed);
      } else {
        setRemoteList((prev) => (prev ? { ...prev, title: trimmed } : prev));
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          await supabase.from("custom_lists").update({ title: trimmed }).eq("id", list.id);
        }
      }
    }
    setIsEditing(false);
    setEditingTitle("");
  };

  const removeFilm = async (item: MovieSummary) => {
    if (!list) return;
    const next = list.movies.filter(
      (m) => !(m.id === item.id && m.media_type === item.media_type)
    );
    if (ownList) {
      await updateListMovies(list.id, next);
    } else {
      setRemoteList((prev) => (prev ? { ...prev, movies: next } : prev));
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.from("custom_lists").update({ movies: next }).eq("id", list.id);
      }
    }
  };

  if (!list && !remoteChecked) {
    return <div className="min-h-screen bg-[#0F1014]" />;
  }

  const title = list ? `${list.title} (${list.movies.length})` : "List not found";

  return (
    <div className="pb-24">
      {/* Sticky top navigation header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0F1014]/95 backdrop-blur-md">
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3 md:px-6">
          {isEditing ? (
            <button
              type="button"
              onClick={cancelEditing}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#181A20] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:text-white md:text-sm"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#181A20] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:text-white md:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          )}
          {isEditing ? (
            <input
              type="text"
              value={editingTitle}
              onChange={(e) => setEditingTitle(e.target.value)}
              className="truncate rounded-md bg-transparent text-center text-base font-bold text-zinc-100 outline-none focus:ring-1 focus:ring-[#F5C518] md:text-lg"
              autoFocus
            />
          ) : (
            <h1 className="truncate text-center text-base font-bold text-zinc-100 md:text-lg">
              {title}
            </h1>
          )}
          {isEditing ? (
            <button
              type="button"
              onClick={saveEditing}
              className="rounded-full bg-[#F5C518] px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-[#0F1014] shadow-sm transition-colors hover:bg-[#ffd234] md:text-sm"
            >
              Done
            </button>
          ) : isOwn && list ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={startEditing}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#181A20] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:text-white md:text-sm"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <Link
                href="/explore"
                className="rounded-full bg-[#F5C518] px-3.5 py-1.5 text-xs font-bold whitespace-nowrap text-[#0F1014] shadow-sm transition-colors hover:bg-[#ffd234] md:text-sm"
              >
                + Add films
              </Link>
            </div>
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
                <div key={`${item.media_type ?? "movie"}-${item.id}`} className="relative">
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => removeFilm(item)}
                      className="absolute -right-1.5 -top-1.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white shadow-md transition-colors hover:bg-red-600"
                      aria-label="Remove film"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {isEditing ? (
                    <div className="block">
                      <MoviePoster
                        movieId={item.id}
                        title={item.title}
                        posterPath={item.poster_path}
                        releaseDate={item.release_date}
                        size="w500"
                        className="aspect-[2/3] w-full rounded-md border border-white/10 bg-[#181A20]"
                      />
                    </div>
                  ) : (
                    <Link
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
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
