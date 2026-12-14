"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Bell, Flame, Film, Star, Users } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { TopHeader } from "@/components/TopHeader";
import { StoryBar } from "@/components/StoryBar";
import { ReviewCard } from "@/components/ReviewCard";
import { MoviePoster } from "@/components/MoviePoster";
import { cn, getMediaHref, getReleaseYear } from "@/lib/utils";
import { ReviewItem } from "@/types/cinesay";

export default function HomePage() {
  const {
    reviews,
    friends,
    currentUser,
    openReviewModal,
    unreadNotificationsCount,
    openNotificationsDrawer,
  } = useCinesay();
  const [feedTab, setFeedTab] = useState<"friends" | "trending">("trending");

  const followedIds = useMemo(() => {
    const ids = new Set<string>([currentUser.id]);
    friends.forEach((f) => {
      if (f.isFollowing) ids.add(f.id);
    });
    return ids;
  }, [friends, currentUser.id]);

  const friendReviewsChronological = useMemo(
    () =>
      reviews
        .filter((r) => followedIds.has(r.userId))
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
    [reviews, followedIds]
  );

  // Weighted trending score for non-friend community reviews:
  // trendingScore = (likesCount * 2 + commentsCount * 3 + aspectRatingsBonus) / Math.pow(hoursSincePosted + 2, 0.8)
  const sortedGlobalReviews = useMemo(() => {
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();
    return [...reviews]
      .filter((r) => !followedIds.has(r.userId))
      .map((review) => {
        const hoursSincePosted =
          (now - new Date(review.createdAt).getTime()) / (1000 * 60 * 60);
        const aspectRatingsBonus = review.tags
          ? Object.values(review.tags).reduce(
              (sum, val) => sum + (typeof val === "number" ? val : 0),
              0
            )
          : 0;
        const trendingScore =
          (review.likesCount * 2 +
            review.comments.length * 3 +
            aspectRatingsBonus) /
          Math.pow(hoursSincePosted + 2, 0.8);
        return { review, trendingScore };
      })
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .map(({ review }) => review);
  }, [reviews, followedIds]);

  // Interleave friend reviews into high-visibility slots (#3, #6, #10, then every 4th)
  const interleavedTrendingReviews = useMemo(() => {
    const result: Array<{
      review: ReviewItem;
      isFriend: boolean;
      justPosted: boolean;
    }> = [];

    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();
    const JUST_POSTED_THRESHOLD = 10 * 60 * 1000; // 10 minutes

    const isJustPosted = (review: ReviewItem) =>
      review.userId === currentUser.id &&
      now - new Date(review.createdAt).getTime() < JUST_POSTED_THRESHOLD;

    // Just-posted review by current user goes at very top (position 0)
    const justPostedReview = friendReviewsChronological.find((r) =>
      isJustPosted(r)
    );

    if (justPostedReview) {
      result.push({
        review: justPostedReview,
        isFriend: true,
        justPosted: true,
      });
    }

    // Top 2 global trending reviews (slots 1-2)
    const top2GlobalIds = new Set<string>();
    const top2Count = Math.min(2, sortedGlobalReviews.length);
    for (let i = 0; i < top2Count; i++) {
      const r = sortedGlobalReviews[i];
      top2GlobalIds.add(r.id);
      result.push({ review: r, isFriend: false, justPosted: false });
    }

    // Remaining friend reviews not already in top 2 global or just-posted
    const remainingFriends = friendReviewsChronological.filter(
      (r) => !top2GlobalIds.has(r.id) && r.id !== justPostedReview?.id
    );

    // Interleave from slot 3 onwards: #3, #6, #10, then every 4th slot
    let friendIndex = 0;
    let globalIndex = 2;
    let currentSlot = result.length + 1; // 1-indexed next slot

    const friendSlots = new Set([3, 6, 10]);

    while (
      friendIndex < remainingFriends.length ||
      globalIndex < sortedGlobalReviews.length
    ) {
      const isFriendSlot =
        friendSlots.has(currentSlot) ||
        (currentSlot > 10 && (currentSlot - 10) % 4 === 0);

      if (isFriendSlot && friendIndex < remainingFriends.length) {
        result.push({
          review: remainingFriends[friendIndex],
          isFriend: true,
          justPosted: isJustPosted(remainingFriends[friendIndex]),
        });
        friendIndex++;
      } else if (globalIndex < sortedGlobalReviews.length) {
        result.push({
          review: sortedGlobalReviews[globalIndex],
          isFriend: false,
          justPosted: false,
        });
        globalIndex++;
      } else if (friendIndex < remainingFriends.length) {
        result.push({
          review: remainingFriends[friendIndex],
          isFriend: true,
          justPosted: isJustPosted(remainingFriends[friendIndex]),
        });
        friendIndex++;
      } else {
        break;
      }
      currentSlot++;
    }

    return result;
  }, [sortedGlobalReviews, friendReviewsChronological, currentUser.id]);

  const notificationButton = (
    <button
      type="button"
      onClick={openNotificationsDrawer}
      aria-label="Open notifications and activity"
      className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#181A20] text-zinc-200 transition-colors hover:border-[#F5C518]/60 hover:text-[#F5C518] md:h-11 md:w-11"
    >
      <Bell className="h-5 w-5" />
      {unreadNotificationsCount > 0 && (
        <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F5C518] px-1 text-xs font-extrabold text-[#0F1014] shadow-[0_0_10px_rgba(245,197,24,0.45)] ring-2 ring-[#0F1014]">
          {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
        </span>
      )}
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-4xl">
      <TopHeader subtitle="Social Film Diary" rightAction={notificationButton} />

      {/* Desktop Page Title + Top-Right Notifications Trigger */}
      <div className="mb-2.5 hidden items-center justify-between gap-4 py-1.5 md:flex">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Home Feed
          </h1>
          <p className="text-xs text-zinc-400">
            Live 24-hour Watching Now stories &amp; friend film logs
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {notificationButton}
        </div>
      </div>

      {/* Full-Width 24h Stories Bar */}
      <StoryBar />

      {/* Centered Single-Column Editorial Feed */}
      <div>
        {/* Feed Mode Toggle: Trending / Friends */}
        <div className="mt-4 mb-5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setFeedTab("trending")}
              className={cn(
                "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full text-sm font-medium whitespace-nowrap transition-all shrink-0",
                feedTab === "trending"
                  ? "border border-transparent bg-[#F5C518] text-[#0F1014] shadow-sm"
                  : "border border-white/10 bg-[#181A20] text-zinc-300 hover:text-white"
              )}
            >
              <Flame className="h-4 w-4 shrink-0" />
              Trending
            </button>
            <button
              type="button"
              onClick={() => setFeedTab("friends")}
              className={cn(
                "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full text-sm font-medium whitespace-nowrap transition-all shrink-0",
                feedTab === "friends"
                  ? "border border-transparent bg-[#F5C518] text-[#0F1014] shadow-sm"
                  : "border border-white/10 bg-[#181A20] text-zinc-300 hover:text-white"
              )}
            >
              <Users className="h-4 w-4 shrink-0" />
              Friends
            </button>
          </div>

          <button
            type="button"
            onClick={() => openReviewModal(null)}
            className="text-sm font-semibold text-[#F5C518] hover:underline"
          >
            + Log a film
          </button>
        </div>

        {/* Mobile/Tablet Trending Spotlight Strip when on Trending tab */}
        {feedTab === "trending" && (
          <section className="mb-6 hidden md:block lg:hidden">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                Trending This Week
              </h2>
              <Link
                href="/explore"
                className="text-xs font-medium text-[#7C5CFF] hover:underline md:text-sm"
              >
                See all
              </Link>
            </div>

            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {interleavedTrendingReviews
                .filter((item) => !item.justPosted)
                .slice(0, 8)
                .map((item) => {
                  const review = item.review;
                  return (
                    <Link
                      key={review.id}
                      href={getMediaHref(review.movie)}
                      className="group relative w-28 shrink-0"
                    >
                      <MoviePoster
                        movieId={review.movie.id}
                        title={review.movie.title}
                        posterPath={review.movie.poster_path}
                        releaseDate={review.movie.release_date}
                        size="w342"
                        compact
                        className="aspect-[2/3] w-full transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                      <span
                        className={cn(
                          "pointer-events-none absolute top-1.5 left-1.5 rounded px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase",
                          review.movie.media_type === "tv"
                            ? "bg-[#7C5CFF]/90 text-white"
                            : "bg-black/75 text-[#F4F4F6]"
                        )}
                      >
                        {review.movie.media_type === "tv" ? "SERIES" : "MOVIE"}
                      </span>
                      <p className="mt-2 line-clamp-1 text-base font-bold leading-snug text-white group-hover:text-[#F5C518]">
                        {review.movie.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-zinc-300">
                        <span>{getReleaseYear(review.movie.release_date)}</span>
                        {review.movie.vote_average > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[#F5C518]">
                            <Star className="h-3 w-3 fill-[#F5C518]" />
                            {review.movie.vote_average.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
            </div>
          </section>
        )}

        {/* Feed Cards */}
        {feedTab === "trending" ? (
          <div className="space-y-5">
            {interleavedTrendingReviews.length > 0 ? (
              <>
                {interleavedTrendingReviews.map((item) => (
                  <div key={item.review.id}>
                    {item.justPosted && (
                      <span className="mb-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F5C518] text-[#0F1014] text-xs font-bold tracking-tight">
                        Just posted
                      </span>
                    )}
                    <ReviewCard
                      key={item.review.id}
                      review={item.review}
                      showFriendBadge={item.isFriend}
                    />
                  </div>
                ))}
              </>
            ) : (
              <div className="cinesay-card flex flex-col items-center justify-center p-4 py-10 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/5 text-zinc-400">
                  <Film className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-100">
                  Your feed is quiet
                </h3>
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-zinc-400">
                  Follow friends in Explore or log your first movie to see activity here.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {friendReviewsChronological.length === 0 ? (
              <div className="cinesay-card flex flex-col items-center justify-center p-4 py-10 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/5 text-zinc-400">
                  <Film className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-zinc-100">
                  No friend activity yet
                </h3>
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-zinc-400">
                  Follow friends in Explore or switch to Trending to see popular reviews from Cinesay.
                </p>
              </div>
            ) : (
              friendReviewsChronological.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
