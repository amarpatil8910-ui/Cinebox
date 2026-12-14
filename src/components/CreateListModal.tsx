"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ListPlus, Trash2, X } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { MovieSummary } from "@/types/cinesay";
import { MovieSearchPicker } from "@/components/MovieSearchPicker";
import { MoviePoster } from "@/components/MoviePoster";
import { getReleaseYear } from "@/lib/utils";

export function CreateListModal() {
  const { isCreateListOpen, closeCreateListModal, createList } = useCinesay();

  return (
    <AnimatePresence>
      {isCreateListOpen && (
        <CreateListModalBody
          onClose={closeCreateListModal}
          onCreate={createList}
        />
      )}
    </AnimatePresence>
  );
}

function CreateListModalBody({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (input: {
    title: string;
    description: string;
    isRanked: boolean;
    movies: MovieSummary[];
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isRanked, setIsRanked] = useState(true);
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const handleAddMovie = (movie: MovieSummary) => {
    setMovies((prev) =>
      prev.some((m) => m.id === movie.id) ? prev : [...prev, movie]
    );
  };

  const handleRemoveMovie = (id: number) => {
    setMovies((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || movies.length === 0) return;
    setSubmitting(true);
    await onCreate({ title, description, isRanked, movies });
    setSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
      />

      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        className="relative z-10 w-[95vw] max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#181A20] p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListPlus className="h-5 w-5 text-[#F5C518]" />
            <h2 className="text-lg font-bold tracking-tight text-[#F4F4F6]">
              Create Movie List
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6]"
            aria-label="Close list creator"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300 md:text-sm">
              List Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Best Rainy-Night Thrillers"
              className="w-full rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder-zinc-500 focus:border-[#F5C518]/60 focus:outline-none md:text-[15px]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-300 md:text-sm">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What connects these films?"
              className="w-full rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder-zinc-500 focus:border-[#F5C518]/60 focus:outline-none md:text-[15px]"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#0F1014]/70 px-3.5 py-2.5">
            <span className="text-xs font-medium text-[#F4F4F6] md:text-sm">
              Numbered / Ranked List
            </span>
            <button
              type="button"
              onClick={() => setIsRanked((p) => !p)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                isRanked
                  ? "bg-[#F5C518] text-[#0F1014]"
                  : "bg-white/10 text-zinc-400"
              }`}
            >
              {isRanked ? "Ranked" : "Unranked"}
            </button>
          </div>

          {movies.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-300 md:text-sm">
                Selected Films ({movies.length})
              </span>
              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                {movies.map((m, idx) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-2.5 rounded-xl bg-[#0F1014] p-2.5"
                  >
                    {isRanked && (
                      <span className="w-5 text-center text-xs font-bold text-[#F5C518]">
                        {idx + 1}
                      </span>
                    )}
                    <MoviePoster
                      movieId={m.id}
                      title={m.title}
                      posterPath={m.poster_path}
                      releaseDate={m.release_date}
                      size="w185"
                      compact
                      className="h-10 w-7 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {m.title}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {getReleaseYear(m.release_date)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMovie(m.id)}
                      className="p-1 text-zinc-400 hover:text-rose-400"
                      aria-label={`Remove ${m.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="mb-2 block text-xs font-semibold text-zinc-300 md:text-sm">
              Add Films to List
            </span>
            <MovieSearchPicker
              onSelect={handleAddMovie}
              placeholder="Search TMDB to add films..."
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !title.trim() || movies.length === 0}
            className="w-full rounded-2xl bg-[#F5C518] py-3 text-sm font-bold text-[#0F1014] shadow-[0_8px_24px_rgba(245,197,24,0.3)] transition-all hover:bg-[#ffd234] disabled:opacity-45"
          >
            {submitting
              ? "Publishing List..."
              : `Create List (${movies.length} films)`}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
