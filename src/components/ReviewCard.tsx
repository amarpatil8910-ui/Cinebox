"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Eye,
  Heart,
  MessageCircle,
  MoreVertical,
  Pencil,
  RotateCcw,
  Send,
  Share2,
  Trash2,
} from "lucide-react";
import { ReviewItem } from "@/types/cinesay";
import { useCinesay } from "@/context/CinesayContext";
import { MoviePoster } from "@/components/MoviePoster";
import { StarRatingDisplay } from "@/components/StarRating";
import { UserAvatar } from "@/components/UserAvatar";
import { cn, formatRelativeTime, getMediaHref, getReleaseYear, getUserHref } from "@/lib/utils";

const TAG_LABELS: Array<{ key: "acting" | "plot" | "visuals" | "soundtrack"; label: string }> = [
  { key: "acting", label: "Acting" },
  { key: "plot", label: "Plot" },
  { key: "visuals", label: "Visuals" },
  { key: "soundtrack", label: "Soundtrack" },
];

export function ReviewCard({
  review,
  showFriendBadge = true,
  onEdit,
  onDelete,
  id,
  highlighted,
}: {
  review: ReviewItem;
  showFriendBadge?: boolean;
  onEdit?: (review: ReviewItem) => void;
  onDelete?: (review: ReviewItem) => void;
  id?: string;
  highlighted?: boolean;
}) {
  const { currentUser, friends, settings, toggleLikeReview, addComment, openShareModal } =
    useCinesay();
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);
  const author = review.userId === currentUser.id ? currentUser : review.user;
  const isFollowedFriend =
    showFriendBadge &&
    review.userId !== currentUser.id &&
    friends.some((f) => f.id === review.userId && f.isFollowing);
  const isBlurred =
    review.hasSpoiler && settings.defaultSpoilerProtection && !spoilerRevealed;
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState("");

  const actionLabel = review.reviewText
    ? review.isRewatch
      ? "rewatched & reviewed"
      : "reviewed"
    : review.isRewatch
    ? "rewatched"
    : "watched";

  const structuredTags = TAG_LABELS.filter(
    (t) => review.tags && typeof review.tags[t.key] === "number"
  );

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(review.id, commentText);
    setCommentText("");
  };

  return (
    <article
      id={id}
      className={cn(
        "cinesay-card rounded-xl p-4 transition-colors hover:border-white/15 md:p-5",
        highlighted && "ring-2 ring-[#F5C518]"
      )}
    >
      {/* Main Horizontal Row: Poster + 3-Row Editorial Content */}
      <div className="flex gap-4">
        <Link
          href={getMediaHref(review.movie)}
          className="group shrink-0 focus:outline-none"
        >
          <MoviePoster
            movieId={review.movie.id}
            title={review.movie.title}
            posterPath={review.movie.poster_path}
            releaseDate={review.movie.release_date}
            size="w342"
            compact
            className="aspect-[2/3] h-auto w-14 rounded-md transition-transform duration-200 group-hover:scale-[1.03] md:w-20 md:rounded-xl"
          />
        </Link>

        <div className="min-w-0 flex-1">
          {/* Row 1: Author Metadata + Action Buttons */}
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <Link
                href={getUserHref(author.username, currentUser.username)}
                className="shrink-0"
              >
                <UserAvatar src={author.avatarUrl} name={author.displayName} size="xs" />
              </Link>
              <p className="truncate text-xs text-zinc-400">
                <Link
                  href={getUserHref(author.username, currentUser.username)}
                  className="font-semibold text-zinc-100 hover:text-[#F5C518]"
                >
                  {author.displayName}
                </Link>{" "}
                {actionLabel}{" "}
                <span className="text-zinc-500">&bull;</span>{" "}
                {formatRelativeTime(review.createdAt)}
              </p>
              {isFollowedFriend && (
                <span className="hidden shrink-0 rounded-full border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 px-2 py-0.5 text-[11px] font-semibold text-[#C4B5FD] md:inline-block">
                  Friend
                </span>
              )}
              {review.isRewatch && (
                <span
                  title="Rewatch"
                  className="hidden shrink-0 items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-[11px] font-medium text-zinc-300 md:inline-flex"
                >
                  <RotateCcw className="h-3 w-3" />
                  Rewatch
                </span>
              )}
            </div>

            {onEdit && review.userId === currentUser.id && (
              <button
                type="button"
                onClick={() => onEdit(review)}
                aria-label={`Edit review of ${review.movie.title}`}
                title="Edit review"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/5 hover:text-white md:hidden"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            )}

            <div className="hidden shrink-0 items-center gap-3 text-xs text-zinc-400 md:flex">
              <button
                type="button"
                onClick={() => toggleLikeReview(review.id)}
                aria-label="Like review"
                className={cn(
                  "inline-flex items-center gap-1 font-medium transition-colors",
                  review.isLiked
                    ? "text-rose-400"
                    : "text-zinc-400 hover:text-zinc-100"
                )}
              >
                <Heart
                  className={cn("h-3.5 w-3.5", review.isLiked && "fill-rose-400")}
                />
                <span>{review.likesCount}</span>
              </button>

              <button
                type="button"
                onClick={() => setCommentsOpen((p) => !p)}
                aria-label="Toggle comments"
                className="inline-flex items-center gap-1 font-medium text-zinc-400 transition-colors hover:text-zinc-100"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{review.comments.length}</span>
              </button>

              <button
                type="button"
                onClick={() => openShareModal(review.movie, review)}
                title="Share to Chat"
                aria-label="Share to Chat"
                className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-0.5 font-medium text-zinc-400 transition-colors hover:bg-[#7C5CFF]/20 hover:text-[#C4B5FD]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Share</span>
              </button>

              {onEdit && review.userId === currentUser.id && (
                <button
                  type="button"
                  onClick={() => onEdit(review)}
                  aria-label={`Edit review of ${review.movie.title}`}
                  className="hidden px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-zinc-300 hover:text-white md:flex items-center gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              )}
              {onDelete && review.userId === currentUser.id && (
                <button
                  type="button"
                  onClick={() => onDelete(review)}
                  aria-label={`Delete review of ${review.movie.title}`}
                  className="hidden px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-red-500/15 border border-white/10 text-xs text-zinc-300 hover:text-red-400 md:flex items-center gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Title, Year, Star Rating & Aspect Chips */}
          <div className="mb-2.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <Link
                href={getMediaHref(review.movie)}
                className="truncate text-base font-bold leading-snug tracking-tight text-white hover:text-[#F5C518]"
              >
                {review.movie.title}{" "}
                <span className="font-normal text-sm text-zinc-400">
                  ({getReleaseYear(review.movie.release_date)})
                </span>
              </Link>
              <StarRatingDisplay rating={review.rating} size="sm" showNumeric />
            </div>

            {structuredTags.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-2">
                {structuredTags.map(({ key, label }) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1 rounded-full border border-white/[0.06] bg-white/[0.04] px-2.5 py-0.5 text-xs font-medium text-zinc-300"
                  >
                    {label}{" "}
                    <span className="font-semibold text-zinc-100">
                      {review.tags?.[key]}/5
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Row 3: Review Body Copy with Spoiler Guard */}
          {review.reviewText && (
            <div className="relative">
              <p
                className={cn(
                  "line-clamp-3 text-sm leading-[1.65] text-zinc-200 transition-all duration-300 md:text-[15px]",
                  isBlurred && "blur-md select-none"
                )}
              >
                {review.reviewText}
              </p>

              {isBlurred && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setSpoilerRevealed(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#7C5CFF]/50 bg-[#181A20]/95 px-3 py-1 text-xs font-semibold text-[#C4B5FD] shadow-lg backdrop-blur-md transition-transform hover:scale-105"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#7C5CFF]" />
                    Tap to reveal spoiler
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile bottom-right actions: Like / Comment / Share only */}
      <div className="mt-3 flex items-center justify-end gap-4 border-t border-white/5 pt-2 md:hidden">
        <button
          type="button"
          onClick={() => toggleLikeReview(review.id)}
          aria-label="Like review"
          className={cn(
            "inline-flex items-center gap-1 text-xs font-medium transition-colors",
            review.isLiked
              ? "text-rose-400"
              : "text-zinc-400 hover:text-zinc-100"
          )}
        >
          <Heart
            className={cn("h-4 w-4", review.isLiked && "fill-rose-400")}
          />
          <span>{review.likesCount}</span>
        </button>

        <button
          type="button"
          onClick={() => setCommentsOpen((p) => !p)}
          aria-label="Toggle comments"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100"
        >
          <MessageCircle className="h-4 w-4" />
          <span>{review.comments.length}</span>
        </button>

        <button
          type="button"
          onClick={() => openShareModal(review.movie, review)}
          title="Share to Chat"
          aria-label="Share to Chat"
          className="inline-flex items-center text-zinc-400 transition-colors hover:text-[#C4B5FD]"
        >
          <Share2 className="h-4 w-4" />
        </button>

        {onDelete && review.userId === currentUser.id && (
          <button
            type="button"
            onClick={() => onDelete(review)}
            aria-label={`Delete review of ${review.movie.title}`}
            className="inline-flex items-center text-zinc-400 transition-colors hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expandable Comment Drawer */}
      <AnimatePresence>
        {commentsOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-2.5 border-t border-white/[0.06] pt-3">
              {review.comments.length === 0 ? (
                <p className="text-xs text-zinc-300 md:text-sm">
                  No replies yet. Start the discussion.
                </p>
              ) : (
                review.comments.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start gap-2.5 rounded-xl bg-[#0F1014]/70 p-3"
                  >
                    <Link
                      href={getUserHref(
                        c.userId === currentUser.id
                          ? currentUser.username
                          : c.userUsername,
                        currentUser.username
                      )}
                      className="shrink-0"
                    >
                      <UserAvatar
                        src={c.userId === currentUser.id ? currentUser.avatarUrl : c.userAvatar}
                        name={c.userId === currentUser.id ? currentUser.displayName : c.userName}
                        size="xs"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Link
                          href={getUserHref(
                            c.userId === currentUser.id
                              ? currentUser.username
                              : c.userUsername,
                            currentUser.username
                          )}
                          className="text-xs font-semibold text-zinc-100 hover:text-[#F5C518] md:text-sm"
                        >
                          {c.userId === currentUser.id ? currentUser.displayName : c.userName}
                        </Link>
                        <span className="text-xs text-zinc-400">
                          {formatRelativeTime(c.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm leading-relaxed text-zinc-200">{c.text}</p>
                    </div>
                  </div>
                ))
              )}

              <form onSubmit={handleCommentSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2 text-sm text-white placeholder-zinc-400 focus:border-[#F5C518]/60 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5C518] text-[#0F1014] disabled:opacity-40"
                  aria-label="Send comment"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
