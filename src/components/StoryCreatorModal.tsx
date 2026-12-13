"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { useCinebox } from "@/context/CineboxContext";
import { MovieSummary, StoryStatus } from "@/types/cinebox";
import { MovieSearchPicker } from "@/components/MovieSearchPicker";
import { MoviePoster } from "@/components/MoviePoster";
import { getReleaseYear } from "@/lib/utils";

const STATUS_OPTIONS: StoryStatus[] = ["Watching Now", "In Theaters", "Rewatching"];
const EMOJI_OPTIONS = ["🍿", "🤯", "😭", "🔥", "🎬", "☕"];

export function StoryCreatorModal() {
  const { isStoryModalOpen, storyModalMovie, closeStoryModal, addStory } = useCinebox();

  return (
    <AnimatePresence>
      {isStoryModalOpen && (
        <StoryCreatorModalBody
          key={storyModalMovie?.id ?? "picker"}
          initialMovie={storyModalMovie}
          onClose={closeStoryModal}
          onSubmit={addStory}
        />
      )}
    </AnimatePresence>
  );
}

function StoryCreatorModalBody({
  initialMovie,
  onClose,
  onSubmit,
}: {
  initialMovie: MovieSummary | null;
  onClose: () => void;
  onSubmit: (input: {
    movie: MovieSummary;
    status: StoryStatus;
    caption: string;
    emoji: string;
  }) => Promise<void>;
}) {
  const [selectedMovie, setSelectedMovie] = useState<MovieSummary | null>(initialMovie);
  const [status, setStatus] = useState<StoryStatus>("Watching Now");
  const [caption, setCaption] = useState("");
  const [emoji, setEmoji] = useState("🍿");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMovie) return;
    setSubmitting(true);
    await onSubmit({ movie: selectedMovie, status, caption, emoji });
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
            <Sparkles className="h-5 w-5 text-[#7C5CFF]" />
            <h2 className="text-lg font-bold tracking-tight text-[#F4F4F6]">
              Post 24h Story
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6]"
            aria-label="Close story creator"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!selectedMovie ? (
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-zinc-400 md:text-sm">
              Pick any movie to generate your full-screen card:
            </p>
            <MovieSearchPicker onSelect={setSelectedMovie} autoFocus />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Preview Card */}
            <div className="flex items-center gap-4 rounded-2xl border border-[#7C5CFF]/30 bg-[#0F1014] p-3.5">
              <MoviePoster
                movieId={selectedMovie.id}
                title={selectedMovie.title}
                posterPath={selectedMovie.poster_path}
                releaseDate={selectedMovie.release_date}
                size="w342"
                className="h-24 w-16 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <span className="inline-flex rounded-full bg-[#7C5CFF]/20 px-2.5 py-0.5 text-xs font-semibold text-[#C4B5FD]">
                  {status} {emoji}
                </span>
                <h3 className="mt-1 truncate text-base font-bold text-white">
                  {selectedMovie.title}
                </h3>
                <p className="text-xs text-zinc-400 md:text-sm">
                  {getReleaseYear(selectedMovie.release_date)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMovie(null)}
                className="text-xs font-medium text-zinc-400 hover:text-[#F4F4F6] md:text-sm"
              >
                Change
              </button>
            </div>

            {/* Status Badge */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-zinc-300 md:text-sm">
                Status Badge
              </label>
              <div className="flex flex-wrap gap-2">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatus(opt)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all md:text-sm ${
                      status === opt
                        ? "bg-[#7C5CFF] text-white shadow-[0_0_14px_rgba(124,92,255,0.45)]"
                        : "border border-white/10 bg-[#0F1014] text-zinc-400 hover:text-[#F4F4F6]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Reaction Emoji */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-zinc-300 md:text-sm">
                Mood / Reaction
              </label>
              <div className="flex gap-2">
                {EMOJI_OPTIONS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg transition-all ${
                      emoji === em
                        ? "bg-[#7C5CFF]/25 ring-2 ring-[#7C5CFF]"
                        : "bg-[#0F1014] hover:bg-white/5"
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {/* Caption */}
            <div>
              <label className="mb-2 block text-xs font-semibold text-zinc-300 md:text-sm">
                Quick Note (Optional)
              </label>
              <input
                type="text"
                maxLength={140}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="e.g. Row G, IMAX sound is unreal..."
                className="w-full rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder-zinc-500 focus:border-[#7C5CFF] focus:outline-none md:text-[15px]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-[#7C5CFF] py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(124,92,255,0.4)] transition-all hover:bg-[#8c6fff] disabled:opacity-60"
            >
              {submitting ? "Sharing Story..." : "Share Story for 24 Hours"}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
