"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Trash2, X } from "lucide-react";
import { useCinebox } from "@/context/CineboxContext";
import { MovieSummary, ReviewItem, ReviewTags } from "@/types/cinebox";
import { MovieSearchPicker } from "@/components/MovieSearchPicker";
import { MoviePoster } from "@/components/MoviePoster";
import { HalfStarPicker } from "@/components/StarRating";
import { getReleaseYear } from "@/lib/utils";

export function ReviewModal() {
  const {
    isReviewModalOpen,
    reviewModalMovie,
    editingReview,
    closeReviewModal,
    addReview,
    updateReview,
    deleteReview,
  } = useCinebox();

  return (
    <AnimatePresence>
      {isReviewModalOpen && (
        <ReviewModalBody
          key={
            editingReview
              ? `edit-${editingReview.id}`
              : (reviewModalMovie?.id ?? "picker")
          }
          initialMovie={editingReview?.movie ?? reviewModalMovie}
          editingReview={editingReview}
          onClose={closeReviewModal}
          onSubmit={
            editingReview
              ? (input) => updateReview(editingReview.id, input)
              : addReview
          }
          onDelete={
            editingReview ? () => deleteReview(editingReview.id) : undefined
          }
        />
      )}
    </AnimatePresence>
  );
}

function ReviewModalBody({
  initialMovie,
  editingReview,
  onClose,
  onSubmit,
  onDelete,
}: {
  initialMovie: MovieSummary | null;
  editingReview?: ReviewItem | null;
  onClose: () => void;
  onDelete?: () => Promise<void>;
  onSubmit: (input: {
    movie: MovieSummary;
    rating: number;
    tags?: ReviewTags;
    reviewText: string;
    watchedDate: string;
    isRewatch: boolean;
    hasSpoiler: boolean;
  }) => Promise<void>;
}) {
  const [selectedMovie, setSelectedMovie] = useState<MovieSummary | null>(initialMovie);
  const [rating, setRating] = useState(editingReview?.rating ?? 4.0);
  const [isRewatch, setIsRewatch] = useState(editingReview?.isRewatch ?? false);
  const [reviewText, setReviewText] = useState(editingReview?.reviewText ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMovie) return;
    setSubmitting(true);
    await onSubmit({
      movie: selectedMovie,
      rating,
      tags: undefined,
      reviewText,
      watchedDate:
        editingReview?.watchedDate || new Date().toISOString().split('T')[0],
      isRewatch,
      hasSpoiler: false,
    });
    setSubmitting(false);
    onClose();
  };

  const handleDelete = async () => {
    if (!editingReview || !onDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    await onDelete();
    setDeleting(false);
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
          <h2 className="text-lg font-bold tracking-tight text-[#F4F4F6]">
            {editingReview
              ? "Edit Review"
              : selectedMovie
              ? "Log & Review Film"
              : "Select Film to Log"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6]"
            aria-label="Close review modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!selectedMovie ? (
          <MovieSearchPicker onSelect={setSelectedMovie} autoFocus />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Selected Movie Summary */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-white/[0.06] bg-[#0F1014] p-3">
              <MoviePoster
                movieId={selectedMovie.id}
                title={selectedMovie.title}
                posterPath={selectedMovie.poster_path}
                releaseDate={selectedMovie.release_date}
                size="w185"
                className="h-20 w-14 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-base font-bold text-white">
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

            {/* Half-Star Selector + Rewatch */}
            <div className="rounded-2xl border border-white/[0.06] bg-[#0F1014]/60 p-4">
              <HalfStarPicker value={rating} onChange={setRating} />
              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => setIsRewatch((p) => !p)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 border transition-colors ${
                    isRewatch
                      ? "bg-[#F5C518]/15 border-[#F5C518]/40 text-[#F5C518]"
                      : "bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Rewatch
                </button>
              </div>
            </div>

            {/* Written Review */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300 md:text-sm">
                Your Review (Optional)
              </label>
              <textarea
                rows={3}
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="What stayed with you after the credits rolled?"
                className="w-full resize-none rounded-2xl border border-white/10 bg-[#0F1014] p-3.5 text-sm leading-relaxed text-[#F4F4F6] placeholder-zinc-500 focus:border-[#F5C518]/60 focus:outline-none md:text-[15px]"
              />
            </div>

            {editingReview ? (
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting || submitting}
                  className="px-4 py-3.5 rounded-2xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-sm font-semibold flex items-center justify-center gap-2 transition-colors shrink-0 disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  {deleting
                    ? "Deleting..."
                    : confirmDelete
                    ? "Confirm Delete?"
                    : "Delete"}
                </button>
                <button
                  type="submit"
                  disabled={submitting || deleting}
                  className="flex-1 py-3.5 bg-[#F5C518] hover:bg-[#e5b714] text-black font-semibold rounded-2xl text-sm transition-colors disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-2xl bg-[#F5C518] py-3 text-sm font-bold text-[#0F1014] shadow-[0_8px_24px_rgba(245,197,24,0.3)] transition-all hover:bg-[#ffd234] disabled:opacity-60"
              >
                {submitting ? "Saving..." : "Save to Film Diary"}
              </button>
            )}
          </form>
        )}
      </motion.div>
    </div>
  );
}
