"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Film,
  Heart,
  MessageCircle,
  MoreVertical,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { MoviePoster } from "@/components/MoviePoster";
import { StarRatingDisplay } from "@/components/StarRating";
import { UserAvatar } from "@/components/UserAvatar";
import {
  cn,
  formatRelativeTime,
  getMediaHref,
  getReleaseYear,
  getUserHref,
} from "@/lib/utils";
import { SegmentedTabs } from "@/components/SegmentedTabs";
import { CommentsDrawer } from "@/components/CommentsDrawer";
import { LikedByModal } from "@/components/LikedByModal";
import { ReviewItem, UserProfile } from "@/types/cinesay";

function formatShortRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 1) return "Now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

type FeedTab = "Friends" | "You";

function ActionMenu({
  review,
  currentUser,
}: {
  review: ReviewItem;
  currentUser: UserProfile;
}) {
  const { openEditReviewModal, deleteReview, openShareModal } = useCinesay();
  const [open, setOpen] = useState(false);
  const isOwn = review.userId === currentUser.id;

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-label="More options"
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
      >
        <MoreVertical className="h-4 w-4" />
      </button>
      {open && isOwn && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1.5 w-48 rounded-xl border border-white/10 bg-[#1C1E26] py-1 shadow-xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openEditReviewModal(review);
            }}
            className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-zinc-200 transition-colors hover:bg-white/10"
          >
            <Pencil className="h-4 w-4" /> Edit Review
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void deleteReview(review.id);
            }}
            className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-rose-300 transition-colors hover:bg-white/10"
          >
            <Trash2 className="h-4 w-4" /> Delete Review
          </button>
        </div>
      )}
      {open && !isOwn && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1.5 w-48 rounded-xl border border-white/10 bg-[#1C1E26] py-1 shadow-xl"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openShareModal(review.movie, review);
            }}
            className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-zinc-200 transition-colors hover:bg-white/10"
          >
            <Share2 className="h-4 w-4" /> Share to Chat
          </button>
        </div>
      )}
    </div>
  );
}

function ReviewRow({
  review,
  currentUser,
}: {
  review: ReviewItem;
  currentUser: UserProfile;
}) {
  const { toggleLikeReview, openShareModal, openCommentsDrawer } = useCinesay();
  const [likedByOpen, setLikedByOpen] = useState(false);
  const isOwn = review.userId === currentUser.id;
  const author = isOwn ? currentUser : review.user;
  const authorLabel = isOwn ? "You" : author.displayName;
  const actionLabel = review.isRewatch ? "rewatched & reviewed" : "reviewed";

  return (
    <div className="border-b border-white/[0.07] py-3.5 px-4 last:border-b-0">
      <div className="flex gap-3">
        <Link
          href={getUserHref(author.username, currentUser.username)}
          className="shrink-0"
        >
          <UserAvatar
            src={author.avatarUrl}
            name={author.displayName}
            size="xs"
            className="w-8 h-8"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="truncate text-xs text-zinc-400">
              <span className="font-semibold text-zinc-100">
                <Link
                  href={getUserHref(author.username, currentUser.username)}
                  className="hover:text-[#F5C518]"
                >
                  {authorLabel}
                </Link>{" "}
              </span>
              {actionLabel}
              <span className="text-zinc-500">&bull;</span>{" "}
              {formatRelativeTime(review.createdAt)}
            </p>
            <span className="text-xs text-zinc-500 shrink-0">
              {formatShortRelativeTime(review.createdAt)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 mb-1.5">
            <Link
              href={getMediaHref(review.movie)}
              className="min-w-0 text-sm font-bold leading-snug text-white hover:text-[#F5C518]"
            >
              {review.movie.title}
            </Link>
            <span className="text-sm text-zinc-400">
              ({getReleaseYear(review.movie.release_date)})
            </span>
          </div>

          <div className="flex items-center gap-1 mb-1.5">
            <StarRatingDisplay rating={review.rating} size="sm" showNumeric />
          </div>

          <div className="flex items-start gap-3 mb-2.5">
            <Link
              href={getMediaHref(review.movie)}
              className="shrink-0"
            >
              <MoviePoster
                movieId={review.movie.id}
                title={review.movie.title}
                posterPath={review.movie.poster_path}
                releaseDate={review.movie.release_date}
                size="w185"
                compact
                className="aspect-[2/3] w-14 rounded-md"
              />
            </Link>
            <p className="min-w-0 text-sm leading-relaxed text-zinc-200 line-clamp-3">
              {review.reviewText}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleLikeReview(review.id)}
                aria-label="Like review"
                className={cn(
                  "inline-flex items-center gap-1 font-medium transition-colors",
                  review.isLiked ? "text-rose-400" : "text-zinc-400 hover:text-zinc-100"
                )}
              >
                <Heart
                  className={cn("h-3.5 w-3.5", review.isLiked && "fill-rose-400")}
                />
              </button>
              <button
                type="button"
                onClick={() => setLikedByOpen(true)}
                aria-label={`Liked by (${review.likesCount})`}
                className="inline-flex items-center gap-1 font-medium text-zinc-400 transition-colors hover:text-zinc-100"
              >
                <span>{review.likesCount}</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openCommentsDrawer(review.id);
                }}
                className="inline-flex items-center gap-1 font-medium text-zinc-400 hover:text-white transition-colors"
                aria-label="View comments"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{review.comments.length}</span>
              </button>
              <button
                type="button"
                onClick={() => openShareModal(review.movie, review)}
                title="Share to Chat"
                className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-0.5 font-medium text-zinc-400 transition-colors hover:bg-[#7C5CFF]/20 hover:text-[#C4B5FD]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Share</span>
              </button>
            </div>
<ActionMenu review={review} currentUser={currentUser} />
          </div>
        </div>
      </div>
      <LikedByModal
        reviewId={review.id}
        open={likedByOpen}
        onClose={() => setLikedByOpen(false)}
      />
    </div>
  );
}

function QuickActionRow({
  review,
  currentUser,
}: {
  review: ReviewItem;
  currentUser: UserProfile;
}) {
  const author = review.userId === currentUser.id ? currentUser : review.user;
  const isOwn = review.userId === currentUser.id;
  const authorLabel = isOwn ? "You" : author.displayName;
  const actionLabel = review.isRewatch ? "rewatched" : "watched";

  return (
    <div className="border-b border-white/[0.07] py-3.5 px-4 last:border-b-0">
      <div className="flex gap-3 items-start">
        <Link
          href={getUserHref(author.username, currentUser.username)}
          className="shrink-0"
        >
          <UserAvatar
            src={author.avatarUrl}
            name={author.displayName}
            size="xs"
            className="w-7 h-7"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <p className="text-sm text-zinc-300">
            <span className="font-semibold text-zinc-100">
              <Link
                href={getUserHref(author.username, currentUser.username)}
                className="hover:text-[#F5C518]"
              >
                {authorLabel}
              </Link>
            </span>{" "}
            {actionLabel} and rated{" "}
            <Link
              href={getMediaHref(review.movie)}
              className="font-semibold text-white hover:text-[#F5C518]"
            >
              {review.movie.title}
            </Link>{" "}
            <StarRatingDisplay rating={review.rating} size="sm" />
            <span className="text-zinc-500">on</span>{" "}
            <span className="text-zinc-500">
              {formatRelativeTime(review.createdAt)}
            </span>
          </p>
          <span className="text-xs text-zinc-500">
            {formatShortRelativeTime(review.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
}

function ActivityRow({ review, currentUser }: { review: ReviewItem; currentUser: UserProfile }) {
  const hasReview = Boolean(review.reviewText?.trim());
  return hasReview ? (
    <ReviewRow review={review} currentUser={currentUser} />
  ) : (
    <QuickActionRow review={review} currentUser={currentUser} />
  );
}

function EmptyState({
  tab,
}: {
  tab: FeedTab;
}) {
  const isFriends = tab === "Friends";
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-4">
      <Film className="mb-3 h-10 w-10 text-zinc-600" />
      <h3 className="text-base font-bold text-zinc-100">
        {isFriends
          ? "No friend activity yet"
          : "You haven't logged any activity yet"}
      </h3>
      <p className="mt-1 max-w-xs text-sm leading-relaxed text-zinc-400">
        {isFriends
          ? "Follow friends to see what they're watching, rating, and reviewing."
          : "Log your first film to see it appear here."}
      </p>
      {!isFriends && (
        <button
          type="button"
          className="mt-4 rounded-full bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0F1014] transition-colors hover:bg-[#e5b714]"
        >
          + Log a film
        </button>
      )}
    </div>
  );
}

export function ReviewsFeed({ showSwitcher = false }: { showSwitcher?: boolean }) {
  const {
    currentUser,
    friends,
    reviews,
  } = useCinesay();

  const [activeTab, setActiveTab] = useState<FeedTab>("Friends");

  const followedIds = useMemo(() => {
    const ids = new Set<string>();
    friends.forEach((f) => {
      if (f.isFollowing) ids.add(f.id);
    });
    return ids;
  }, [friends]);

  const friendActivity = useMemo(() => {
    return reviews
      .filter((r) => followedIds.has(r.userId))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [reviews, followedIds]);

  const myActivity = useMemo(() => {
    return reviews
      .filter((r) => r.userId === currentUser.id)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [reviews, currentUser.id]);

  // /reviews "Friends" tab merges followed-friend activity with the current
  // user's own activity, newest-first. Home stays friends-only (showSwitcher off).
  const friendsAndOwn = useMemo(() => {
    return [...friendActivity, ...myActivity].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [friendActivity, myActivity]);

  const activeFeed =
    !showSwitcher
      ? friendActivity
      : activeTab === "Friends"
        ? friendsAndOwn
        : myActivity;

  return (
    <div className="space-y-2">
      {showSwitcher && (
        <SegmentedTabs
          tabs={[
            { key: "Friends", label: "Friends" },
            { key: "You", label: "You" },
          ]}
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key as FeedTab)}
          wrapperClassName="grid grid-cols-2 gap-1 w-full max-w-md mx-auto bg-[#181A20] p-0.5 rounded-xl border border-white/[0.07]"
          chipClassName="w-full py-1.5 px-3 rounded-[10px] text-xs font-semibold"
        />
      )}

      {/* Feed: friends' reviews/activity only, or friends/you when showSwitcher */}
      <div className="px-1">
        {activeFeed.length === 0 ? (
          <EmptyState tab={activeTab} />
        ) : (
          activeFeed.map((review) => (
            <ActivityRow
              key={review.id}
              review={review}
              currentUser={currentUser}
            />
          ))
        )}
      </div>
      <CommentsDrawer />
    </div>
  );
}
