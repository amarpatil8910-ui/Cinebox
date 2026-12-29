"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Eye,
  Heart,
  MessageCircle,
  MoreVertical,
  Pencil,
  Send,
  Share2,
  Trash2,
} from "lucide-react";
import { ReviewItem } from "@/types/cinesay";
import { useCinesay } from "@/context/CinesayContext";
import { MoviePoster } from "@/components/MoviePoster";
import { StarRatingDisplay } from "@/components/StarRating";
import { UserAvatar } from "@/components/UserAvatar";
import { LikedByModal } from "@/components/LikedByModal";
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
  showTags = true,
  id,
  highlighted,
}: {
  review: ReviewItem;
  showFriendBadge?: boolean;
  showTags?: boolean;
  id?: string;
  highlighted?: boolean;
}) {
  const {
    currentUser,
    settings,
    friends,
    toggleLikeReview,
    addComment,
    openShareModal,
    openEditReviewModal,
    deleteReview,
  } = useCinesay();
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [likedByOpen, setLikedByOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isOwn = review.userId === currentUser.id;
  const author = isOwn ? currentUser : review.user;
  const isBlurred =
    review.hasSpoiler && settings.defaultSpoilerProtection && !spoilerRevealed;
  const isFollowedFriend =
    showFriendBadge &&
    review.userId !== currentUser.id &&
    friends.some((f) => f.id === review.userId && f.isFollowing);

  const actionLabel = review.reviewText
    ? review.isRewatch
      ? "rewatched & reviewed"
      : "reviewed"
    : review.isRewatch
    ? "rewatched"
    : "watched";

  const structuredTags = showTags
    ? TAG_LABELS.filter(
        (t) => review.tags && typeof review.tags[t.key] === "number"
      )
    : [];

  // Close the 3-dot menu on outside click / Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const handleDelete = () => {
    setMenuOpen(false);
    if (window.confirm(`Delete your review of "${review.movie.title}"?`)) {
      void deleteReview(review.id);
    }
  };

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
        "bg-[#181A20] border border-white/[0.07] rounded-2xl p-3.5 transition-colors hover:border-white/15",
        highlighted && "ring-2 ring-[#F5C518]"
      )}
    >
      <div className="flex gap-3">
        <Link href={getMediaHref(review.movie)} className="shrink-0">
          <MoviePoster
            movieId={review.movie.id}
            title={review.movie.title}
            posterPath={review.movie.poster_path}
            releaseDate={review.movie.release_date}
            size="w185"
            compact
            className="aspect-[2/3] w-16 rounded-lg object-cover"
          />
        </Link>

        <div className="min-w-0 flex-1">
          {/* Author row */}
          <div className="flex items-center gap-2">
            <Link
              href={getUserHref(author.username, currentUser.username)}
              className="shrink-0"
            >
              <UserAvatar
                src={author.avatarUrl}
                name={author.displayName}
                className="h-6 w-6 rounded-full"
              />
            </Link>
            <p className="min-w-0 truncate text-xs text-zinc-400">
              <Link
                href={getUserHref(author.username, currentUser.username)}
                className="font-bold text-zinc-100 hover:text-[#F5C518]"
              >
                {author.displayName}
              </Link>{" "}
              {actionLabel}{" "}
              <span className="text-zinc-500">&bull;</span>{" "}
              {formatRelativeTime(review.createdAt)}
            </p>
            {isFollowedFriend && (
              <span className="hidden shrink-0 rounded-full bg-[#7C5CFF]/15 px-2 py-0.5 text-[10px] font-semibold text-[#C4B5FD] md:inline-block">
                Friend
              </span>
            )}
            {isOwn && (
              <div className="relative ml-auto shrink-0" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((p) => !p)}
                  aria-label="Review options"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.12 }}
                      role="menu"
                      className="absolute right-0 top-full z-30 mt-1 w-44 overflow-hidden rounded-xl border border-white/10 bg-[#1C1E26] py-1 shadow-xl"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          openEditReviewModal(review);
                        }}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-zinc-200 transition-colors hover:bg-white/10"
                      >
                        <Pencil className="h-4 w-4" /> Edit
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleDelete}
                        className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-rose-300 transition-colors hover:bg-white/10"
                      >
                        <Trash2 className="h-4 w-4" /> Delete
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Movie title row */}
          <div className="mt-1.5">
            <Link
              href={getMediaHref(review.movie)}
              className="block truncate text-base font-bold leading-snug text-white hover:text-[#F5C518]"
            >
              {review.movie.title}{" "}
              <span className="font-normal text-sm text-zinc-400">
                ({getReleaseYear(review.movie.release_date)})
              </span>
            </Link>
          </div>

          {/* Rating row (own line) */}
          <div className="mt-1">
            <StarRatingDisplay rating={review.rating} size="sm" showNumeric />
          </div>

          {/* Review text with spoiler guard */}
          {review.reviewText && (
            <div className="relative mt-2">
              <p
                className={cn(
                  "line-clamp-3 text-sm leading-relaxed text-zinc-200",
                  isBlurred && "blur-md select-none"
                )}
              >
                {review.reviewText}
              </p>
              {isBlurred && (
                <button
                  type="button"
                  onClick={() => setSpoilerRevealed(true)}
                  className="absolute inset-0 flex items-center justify-center rounded-lg bg-[#181A20]/60 backdrop-blur-sm"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7C5CFF]/50 bg-[#181A20]/95 px-3 py-1 text-xs font-semibold text-[#C4B5FD]">
                    <Eye className="h-3.5 w-3.5 text-[#7C5CFF]" />
                    Tap to reveal spoiler
                  </span>
                </button>
              )}
            </div>
          )}

          {structuredTags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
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
      </div>

      {/* Footer: split Like (heart toggles, count -> Liked by), Comment, Share */}
      <div className="mt-3 flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.06] pt-2.5 sm:gap-4">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleLikeReview(review.id);
          }}
          aria-label="Like review"
          className={cn(
            "inline-flex items-center gap-1 text-xs font-medium transition-colors",
            review.isLiked
              ? "text-rose-400"
              : "text-zinc-400 hover:text-zinc-100"
          )}
        >
          <Heart className={cn("h-4 w-4", review.isLiked && "fill-rose-400")} />
        </button>
        <button
          type="button"
          onClick={() => setLikedByOpen(true)}
          aria-label={`Who liked this review (${review.likesCount})`}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100"
        >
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
          aria-label="Share to Chat"
          className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-zinc-400 transition-colors hover:bg-[#7C5CFF]/20 hover:text-[#C4B5FD]"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Share</span>
        </button>
        <LikedByModal
          reviewId={review.id}
          open={likedByOpen}
          onClose={() => setLikedByOpen(false)}
        />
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
                      <p className="mt-0.5 text-sm leading-relaxed text-zinc-200">
                        {c.text}
                      </p>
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