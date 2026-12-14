"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Bookmark,
  Calendar,
  ChevronRight,
  Film,
  Heart,
  Layers,
  LayoutGrid,
  List as ListIcon,
  ListPlus,
  Loader2,
  MessageCircle,
  MessageSquareQuote,
  MoreVertical,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  Share2,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { TopHeader } from "@/components/TopHeader";
import { MoviePoster } from "@/components/MoviePoster";
import { StarRatingDisplay } from "@/components/StarRating";
import { ReviewCard } from "@/components/ReviewCard";
import { UserAvatar } from "@/components/UserAvatar";
import { EditProfileModal } from "@/components/EditProfileModal";
import { AvatarLightboxModal } from "@/components/AvatarLightboxModal";
import {
  ProfileModalSection,
  ProfileViewAllModal,
} from "@/components/ProfileViewAllModal";
import { FollowListModal } from "@/components/FollowListModal";
import { TMDB_GENRE_MAP, getTrendingAll, searchAllMedia } from "@/lib/tmdb";
import { MovieSummary } from "@/types/cinesay";
import { cn, formatRelativeTime, getMediaHref, getReleaseYear } from "@/lib/utils";

type ProfileTab = "diary" | "reviews" | "watchlist" | "lists" | "stats";
type ViewMode = "grid" | "list";

function ViewModeToggle({
  value,
  onChange,
  label,
}: {
  value: ViewMode;
  onChange: (next: ViewMode) => void;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-xl border border-white/[0.08] bg-[#0F1014] p-0.5"
    >
      <button
        type="button"
        onClick={() => onChange("grid")}
        aria-label="Grid view"
        aria-pressed={value === "grid"}
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
          value === "grid"
            ? "bg-[#F5C518] text-[#0F1014]"
            : "text-[#9CA3AF] hover:text-[#F4F4F6]"
        )}
      >
        <LayoutGrid className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => onChange("list")}
        aria-label="List view"
        aria-pressed={value === "list"}
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
          value === "list"
            ? "bg-[#F5C518] text-[#0F1014]"
            : "text-[#9CA3AF] hover:text-[#F4F4F6]"
        )}
      >
        <ListIcon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

const DIARY_PREVIEW_LIMIT = 5;
const REVIEWS_PER_PAGE = 10;
const FAVORITES_PREVIEW_LIMIT = 6;
const WATCHLIST_PREVIEW_LIMIT = 6;
const LIST_POSTERS_PREVIEW_LIMIT = 4;

export default function ProfilePage() {
  const router = useRouter();
  const {
    currentUser,
    friends,
    followers,
    settings,
    reviews,
    watchlist,
    favorites,
    lists,
    openCreateListModal,
    openFavoritesModal,
    openReviewModal,
    openEditReviewModal,
    deleteReview,
    openShareModal,
    toggleLikeReview,
    addComment,
    toggleFavorite,
    toggleWatchlist,
  } = useCinesay();

  const [activeTab, setActiveTab] = useState<ProfileTab>("watchlist");
  const [reviewsViewMode, setReviewsViewMode] = useState<ViewMode>("list");
  const [reviewsSearch, setReviewsSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [highlightedReviewId, setHighlightedReviewId] = useState<string | null>(null);
  const appliedReviewParamRef = useRef<string | null>(null);
  const [openCommentReviewId, setOpenCommentReviewId] = useState<string | null>(null);
  const [openMenuReviewId, setOpenMenuReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Reset to the first page whenever the review search query changes
  useEffect(() => {
    queueMicrotask(() => setCurrentPage(1));
  }, [reviewsSearch]);
  const [listsViewMode, setListsViewMode] = useState<ViewMode>("list");

  // Mobile (<768px) always uses the clean list layout for Reviews and Lists
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const applyMobileListView = () => {
      if (media.matches) {
        setReviewsViewMode("list");
        setListsViewMode("list");
      }
    };
    applyMobileListView();
    media.addEventListener("change", applyMobileListView);
    return () => media.removeEventListener("change", applyMobileListView);
  }, []);
  const [revealedListSpoilers, setRevealedListSpoilers] = useState<
    Record<string, boolean>
  >({});
  const [viewAllSection, setViewAllSection] =
    useState<ProfileModalSection>(null);
  const [followModalMode, setFollowModalMode] = useState<
    "followers" | "following" | null
  >(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isAvatarPreviewOpen, setIsAvatarPreviewOpen] = useState(false);
  const [isWatchlistModalOpen, setIsWatchlistModalOpen] = useState(false);
  const [watchlistSearch, setWatchlistSearch] = useState("");
  const [watchlistResults, setWatchlistResults] = useState<MovieSummary[]>([]);
  const [watchlistSearchLoading, setWatchlistSearchLoading] = useState(false);

  // Same TMDB search helper as MovieSearchPicker; trending when query is empty
  useEffect(() => {
    if (!isWatchlistModalOpen) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (!cancelled) setWatchlistSearchLoading(true);
      const data = watchlistSearch.trim()
        ? await searchAllMedia(watchlistSearch, "all")
        : await getTrendingAll("all");
      if (!cancelled) {
        setWatchlistResults(data.slice(0, 14));
        setWatchlistSearchLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isWatchlistModalOpen, watchlistSearch]);

  const followModalUsers = useMemo(() => {
    if (followModalMode === "following") {
      return friends.filter((f) => f.isFollowing);
    }
    if (followModalMode === "followers") {
      return followers;
    }
    return [];
  }, [followModalMode, friends, followers]);

  const myReviews = useMemo(
    () =>
      reviews
        .filter((r) => r.userId === currentUser.id)
        .sort(
          (a, b) =>
            new Date(b.watchedDate).getTime() - new Date(a.watchedDate).getTime()
        ),
    [reviews, currentUser.id]
  );

  const previewDiary = useMemo(
    () => myReviews.slice(0, DIARY_PREVIEW_LIMIT),
    [myReviews]
  );

  // Group preview diary logs by Month Year
  const diaryByMonth = useMemo(() => {
    const groups: Record<string, typeof previewDiary> = {};
    for (const rev of previewDiary) {
      const dateObj = new Date(rev.watchedDate || rev.createdAt);
      const label = dateObj.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });
      if (!groups[label]) groups[label] = [];
      groups[label].push(rev);
    }
    return Object.entries(groups);
  }, [previewDiary]);

  const writtenReviews = useMemo(
    () => myReviews.filter((r) => r.reviewText.trim().length > 0),
    [myReviews]
  );

  const filteredReviews = useMemo(() => {
    const q = reviewsSearch.trim().toLowerCase();
    if (!q) return writtenReviews;
    return writtenReviews.filter(
      (r) =>
        r.movie.title.toLowerCase().includes(q) ||
        r.reviewText.toLowerCase().includes(q)
    );
  }, [writtenReviews, reviewsSearch]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredReviews.length / REVIEWS_PER_PAGE)
  );
  const safeReviewsPage = Math.min(currentPage, totalPages);
  const paginatedReviews = filteredReviews.slice(
    (safeReviewsPage - 1) * 10,
    safeReviewsPage * 10
  );

  // Deep link from a shared review in Messages: ?tab=reviews&reviewId=<id>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (
      tabParam === "diary" ||
      tabParam === "reviews" ||
      tabParam === "watchlist" ||
      tabParam === "lists" ||
      tabParam === "stats"
    ) {
      queueMicrotask(() => setActiveTab(tabParam));
    }
    const reviewId = params.get("reviewId");
    if (!reviewId || appliedReviewParamRef.current === reviewId) return;
    const idx = writtenReviews.findIndex((r) => r.id === reviewId);
    if (idx === -1) return;
    appliedReviewParamRef.current = reviewId;
    queueMicrotask(() => {
      setActiveTab("reviews");
      setCurrentPage(Math.floor(idx / 10) + 1);
      setHighlightedReviewId(reviewId);
    });
  }, [writtenReviews]);

  // Scroll the highlighted review into view, then fade the ring
  useEffect(() => {
    if (!highlightedReviewId) return;
    const scrollTimer = setTimeout(() => {
      document
        .getElementById(`review-${highlightedReviewId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 350);
    const clearTimer = setTimeout(() => setHighlightedReviewId(null), 3000);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [highlightedReviewId, activeTab, currentPage]);

  const previewFavorites = useMemo(
    () => favorites.slice(0, FAVORITES_PREVIEW_LIMIT),
    [favorites]
  );

  const previewWatchlist = useMemo(
    () => watchlist.slice(0, WATCHLIST_PREVIEW_LIMIT),
    [watchlist]
  );

  // Stats computation
  const stats = useMemo(() => {
    const totalFilms = myReviews.length;
    const avgRating =
      totalFilms > 0
        ? myReviews.reduce((acc, r) => acc + r.rating, 0) / totalFilms
        : 0;

    const genreCounts: Record<string, number> = {};
    for (const rev of myReviews) {
      const ids = rev.movie.genre_ids || [];
      for (const gid of ids) {
        const name = TMDB_GENRE_MAP[gid];
        if (name) {
          genreCounts[name] = (genreCounts[name] || 0) + 1;
        }
      }
    }

    const sortedGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const maxCount = sortedGenres[0]?.[1] || 1;
    return { totalFilms, avgRating, sortedGenres, maxCount };
  }, [myReviews]);

  // In-watchlist titles first in the Add to Watchlist modal (stable sort)
  const sortedWatchlistResults = [...watchlistResults].sort((a, b) => {
    const aIn = watchlist.some(
      (w) =>
        w.id === a.id &&
        (w.media_type ?? "movie") === (a.media_type ?? "movie")
    );
    const bIn = watchlist.some(
      (w) =>
        w.id === b.id &&
        (w.media_type ?? "movie") === (b.media_type ?? "movie")
    );
    return Number(bIn) - Number(aIn);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <TopHeader subtitle="Film Diary & Stats" />

      {/* User Header Card */}
      <section className="cinesay-card relative mb-6 rounded-xl p-3.5 sm:p-5">
        <Link
          href="/settings"
          aria-label="Open Settings"
          title="Account & App Settings"
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-[#0F1014]/80 text-zinc-400 transition-colors hover:border-[#F5C518]/50 hover:text-[#F5C518]"
        >
          <Settings className="h-4 w-4" />
        </Link>

        <div className="flex flex-col gap-3 pr-10 sm:flex-row sm:items-center sm:justify-between sm:pr-12">
          <div className="flex items-center gap-3">
            <div className="relative inline-block shrink-0">
              <button
                type="button"
                onClick={() => setIsAvatarPreviewOpen(true)}
                aria-label="View profile photo"
                title="Click to enlarge profile photo"
                className="group relative block cursor-pointer rounded-full transition-transform hover:scale-[1.03] focus:outline-none"
              >
                <UserAvatar
                  src={currentUser.avatarUrl}
                  name={currentUser.displayName}
                  size="xl"
                  className="h-16 w-16 ring-2 ring-[#F5C518]/60 transition-all group-hover:ring-[#F5C518] sm:h-20 sm:w-20"
                />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditProfileOpen(true);
                }}
                aria-label="Edit Profile"
                title="Edit Profile"
                className="absolute -right-0.5 -bottom-0.5 z-10 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-[#181A20] bg-[#F5C518] text-black shadow-md transition-transform hover:scale-105"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-zinc-100 md:text-2xl">
                {currentUser.displayName}
              </h1>
              <p className="text-xs font-medium text-[#7C5CFF] md:text-sm">
                @{currentUser.username}
              </p>
              <p className="mt-1 line-clamp-2 max-w-xl text-sm leading-snug text-zinc-200">
                {currentUser.bio}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 border-t border-white/[0.07] pt-2.5 sm:border-t-0 sm:pt-0">
            <div className="text-center">
              <div className="text-lg font-bold text-zinc-100">
                {myReviews.length}
              </div>
              <div className="text-xs text-zinc-400">Films</div>
            </div>
            <div className="h-6 w-px bg-white/10" />
            <button
              type="button"
              onClick={() => setFollowModalMode("followers")}
              className="text-center transition-opacity hover:opacity-80"
            >
              <div className="text-lg font-bold text-zinc-100">
                {currentUser.followersCount}
              </div>
              <div className="text-xs text-zinc-400">Followers</div>
            </button>
            <div className="h-6 w-px bg-white/10" />
            <button
              type="button"
              onClick={() => setFollowModalMode("following")}
              className="text-center transition-opacity hover:opacity-80"
            >
              <div className="text-lg font-bold text-zinc-100">
                {currentUser.followingCount}
              </div>
              <div className="text-xs text-zinc-400">Following</div>
            </button>
          </div>
        </div>
      </section>

      {/* 5 Profile Sub-Tabs */}
      <div className="no-scrollbar mt-5 mb-6 flex items-center gap-2.5 overflow-x-auto pb-1">
        {(
          [
            {
              key: "watchlist",
              label: "Watchlists & Favourites",
              icon: Bookmark,
            },
            { key: "reviews", label: "Reviews", icon: MessageSquareQuote },
            { key: "lists", label: "Lists", icon: Layers },
            { key: "diary", label: "Diary", icon: Calendar },
            { key: "stats", label: "Stats", icon: BarChart3 },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={cn(
              "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full text-sm font-medium whitespace-nowrap transition-all shrink-0",
              activeTab === key
                ? "border border-transparent bg-[#F5C518] text-[#0F1014]"
                : "border border-white/10 bg-[#181A20] text-zinc-300 hover:text-white"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: DIARY */}
      {activeTab === "diary" && (
        <section className="space-y-4">
          {myReviews.length > 0 && (
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                Recent Logs ({previewDiary.length} of {myReviews.length})
              </span>
              {myReviews.length > DIARY_PREVIEW_LIMIT && (
                <button
                  type="button"
                  onClick={() => setViewAllSection({ type: "diary" })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5C518] hover:underline md:text-sm"
                >
                  View All ({myReviews.length})
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {diaryByMonth.length === 0 ? (
            <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-10 text-center">
              <Film className="mx-auto mb-2 h-7 w-7 text-zinc-400" />
              <p className="text-base font-semibold text-[#F4F4F6]">
                No films logged yet
              </p>
              <button
                type="button"
                onClick={() => openReviewModal(null)}
                className="mt-3 rounded-full bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0F1014] md:text-sm"
              >
                Log your first movie
              </button>
            </div>
          ) : (
            diaryByMonth.map(([monthLabel, entries]) => (
              <div key={monthLabel} className="space-y-3">
                <h2 className="px-1 text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                  {monthLabel}
                </h2>
                <div className="rounded-xl border border-white/[0.07] bg-[#181A20] divide-y divide-white/[0.06] overflow-hidden">
                  {entries.map((entry) => {
                    const day = new Date(
                      entry.watchedDate || entry.createdAt
                    ).getDate();
                    return (
                      <Link
                        key={entry.id}
                        href={getMediaHref(entry.movie)}
                        className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-white/[0.02] md:px-5 md:py-4"
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-[#0F1014] text-sm font-bold text-zinc-100">
                            {day}
                          </div>
                          <MoviePoster
                            movieId={entry.movie.id}
                            title={entry.movie.title}
                            posterPath={entry.movie.poster_path}
                            releaseDate={entry.movie.release_date}
                            size="w185"
                            compact
                            className="aspect-[2/3] h-auto w-10 shrink-0 rounded-lg"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-base font-bold leading-snug text-white">
                              {entry.movie.title}
                            </p>
                            <div className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
                              <span>{getReleaseYear(entry.movie.release_date)}</span>
                              {entry.isRewatch && (
                                <span className="inline-flex items-center gap-1 text-[#7C5CFF]">
                                  <RotateCcw className="h-3 w-3" /> Rewatch
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <StarRatingDisplay rating={entry.rating} size="sm" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 2: REVIEWS */}
      {activeTab === "reviews" && (
        <section className="space-y-4">
          <div className="px-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                ALL REVIEWS ({filteredReviews.length})
              </span>
              <div className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={reviewsSearch}
                  onChange={(e) => setReviewsSearch(e.target.value)}
                  placeholder="Search reviews by title or keyword..."
                  aria-label="Search reviews"
                  className="hidden w-56 bg-[#181A20] border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:border-[#F5C518] focus:outline-none md:block"
                />
                <span className="hidden shrink-0 md:block">
                  <ViewModeToggle
                    value={reviewsViewMode}
                    onChange={setReviewsViewMode}
                    label="Reviews view mode"
                  />
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setReviewsSearch("");
                    setCurrentPage(1);
                    openReviewModal(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F5C518] text-black text-xs font-semibold whitespace-nowrap shadow-sm transition-colors hover:bg-[#e5b714] md:rounded-xl md:px-3.5 md:py-2"
                >
                  + Add Review
                </button>
              </div>
            </div>
            {/* Mobile-only second row: full-width search (no view toggle on mobile) */}
            <div className="mt-2.5 flex items-center gap-2 md:hidden">
              <input
                type="text"
                value={reviewsSearch}
                onChange={(e) => setReviewsSearch(e.target.value)}
                placeholder="Search reviews by title"
                aria-label="Search reviews"
                className="h-10 w-full flex-1 min-w-0 bg-[#181A20] border border-white/10 rounded-xl px-3.5 text-sm text-white focus:border-[#F5C518] focus:outline-none"
              />
            </div>
          </div>

          {filteredReviews.length === 0 ? (
            <div className="cinesay-card p-10 text-center text-sm text-zinc-400">
              {writtenReviews.length === 0
                ? "You haven't written any reviews yet."
                : "No reviews matched your search."}
            </div>
          ) : reviewsViewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
              {paginatedReviews.map((rev) => (
                <ReviewCard
                  key={rev.id}
                  review={rev}
                  onEdit={openEditReviewModal}
                  id={`review-${rev.id}`}
                  highlighted={highlightedReviewId === rev.id}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {paginatedReviews.map((rev) => {
                const blurred =
                  rev.hasSpoiler &&
                  settings.defaultSpoilerProtection &&
                  !revealedListSpoilers[rev.id];

                return (
                  <article
                    key={rev.id}
                    id={`review-${rev.id}`}
                    className={cn(
                      "cinesay-card flex items-start gap-3 rounded-xl p-4 transition-colors hover:border-white/15 md:gap-4 md:p-5",
                      highlightedReviewId === rev.id && "ring-2 ring-[#F5C518]"
                    )}
                  >
                    <Link
                      href={getMediaHref(rev.movie)}
                      className="shrink-0"
                    >
                      <MoviePoster
                        movieId={rev.movie.id}
                        title={rev.movie.title}
                        posterPath={rev.movie.poster_path}
                        releaseDate={rev.movie.release_date}
                        size="w185"
                        compact
                        className="aspect-[2/3] h-auto w-14 rounded-md md:w-20 md:rounded-xl"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      {/* Mobile header: title/year + ⋮ menu, stars, timestamp */}
                      <div className="md:hidden">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={getMediaHref(rev.movie)}
                            className="min-w-0 flex-1 text-base font-semibold leading-snug text-white"
                          >
                            {rev.movie.title}{" "}
                            <span className="text-xs font-normal whitespace-nowrap text-zinc-400">
                              ({getReleaseYear(rev.movie.release_date)})
                            </span>
                          </Link>
                          <div className="relative shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenuReviewId(
                                  openMenuReviewId === rev.id ? null : rev.id
                                )
                              }
                              aria-label={`More options for ${rev.movie.title}`}
                              aria-haspopup="menu"
                              aria-expanded={openMenuReviewId === rev.id}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                            >
                              <MoreVertical className="h-5 w-5" />
                            </button>
                            {openMenuReviewId === rev.id && (
                              <div
                                role="menu"
                                className="absolute top-9 right-0 z-20 w-44 rounded-xl border border-white/10 bg-[#1C1E26] py-1 shadow-xl"
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuReviewId(null);
                                    openEditReviewModal(rev);
                                  }}
                                  className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-zinc-200 transition-colors hover:bg-white/10"
                                >
                                  <Pencil className="h-4 w-4" /> Edit Review
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuReviewId(null);
                                    void deleteReview(rev.id);
                                  }}
                                  className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-rose-300 transition-colors hover:bg-white/10"
                                >
                                  <Trash2 className="h-4 w-4" /> Delete Review
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#F5C518]">
                          <Star className="h-4 w-4 fill-[#F5C518]" />
                          {rev.rating.toFixed(1)}
                        </span>
                        <p className="mt-0.5 text-xs whitespace-nowrap text-zinc-400">
                          Logged {formatRelativeTime(rev.createdAt)}
                        </p>
                      </div>

                      <div className="mb-2 hidden items-center justify-between gap-3 md:flex">
                        <span className="text-xs text-zinc-400">
                          Logged {formatRelativeTime(rev.createdAt)}
                        </span>

                        <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-400">
                          <button
                            type="button"
                            onClick={() => toggleLikeReview(rev.id)}
                            className={cn(
                              "inline-flex items-center gap-1 font-medium transition-colors",
                              rev.isLiked
                                ? "text-rose-400"
                                : "text-zinc-400 hover:text-zinc-100"
                            )}
                          >
                            <Heart
                              className={cn(
                                "h-3.5 w-3.5",
                                rev.isLiked && "fill-rose-400"
                              )}
                            />
                            {rev.likesCount}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenCommentReviewId(
                                openCommentReviewId === rev.id ? null : rev.id
                              );
                              setReplyText('');
                            }}
                            aria-label={`Toggle comments on ${rev.movie.title}`}
                            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            {rev.comments?.length || 0}
                          </button>
                          <button
                            type="button"
                            onClick={() => openShareModal(rev.movie, rev)}
                            aria-label={`Share ${rev.movie.title} to chat`}
                            className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-0.5 font-medium text-zinc-400 transition-colors hover:bg-[#7C5CFF]/20 hover:text-[#C4B5FD]"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            <span className="hidden md:inline">Share</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditReviewModal(rev)}
                            aria-label={`Edit review of ${rev.movie.title}`}
                            className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-zinc-300 hover:text-white flex items-center gap-1.5"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        </div>
                      </div>

                      <div className="mb-2.5 hidden min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 md:flex">
                        <Link
                          href={getMediaHref(rev.movie)}
                          className="truncate text-base font-bold leading-snug text-white hover:text-[#F5C518]"
                        >
                          {rev.movie.title}
                        </Link>
                        <span className="text-sm text-zinc-400">
                          ({getReleaseYear(rev.movie.release_date)})
                        </span>
                        <StarRatingDisplay rating={rev.rating} size="sm" showNumeric />
                      </div>

                      <div className="relative">
                        <p
                          onClick={() => {
                            if (blurred) {
                              setRevealedListSpoilers((prev) => ({
                                ...prev,
                                [rev.id]: true,
                              }));
                            }
                          }}
                          className={cn(
                            "mt-2.5 line-clamp-3 text-sm leading-relaxed text-zinc-200 md:mt-0 md:text-[15px] md:leading-[1.65]",
                            blurred && "cursor-pointer blur-sm select-none"
                          )}
                        >
                          {rev.reviewText}
                        </p>
                      </div>

                      {/* Mobile footer actions */}
                      <div className="mt-3 flex items-center justify-between border-t border-white/10 px-1 pt-2.5 md:hidden">
                        <button
                          type="button"
                          onClick={() => toggleLikeReview(rev.id)}
                          aria-label={`Like ${rev.movie.title}`}
                          className={cn(
                            "inline-flex items-center gap-1.5 text-sm font-medium transition-colors",
                            rev.isLiked
                              ? "text-rose-400"
                              : "text-zinc-400 hover:text-zinc-100"
                          )}
                        >
                          <Heart
                            className={cn(
                              "h-4 w-4",
                              rev.isLiked && "fill-rose-400"
                            )}
                          />
                          {rev.likesCount}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuReviewId(null);
                            setOpenCommentReviewId(
                              openCommentReviewId === rev.id ? null : rev.id
                            );
                            setReplyText('');
                          }}
                          aria-label={`Toggle comments on ${rev.movie.title}`}
                          className="inline-flex items-center gap-1.5 text-sm text-zinc-400 transition-colors hover:text-white"
                        >
                          <MessageCircle className="h-4 w-4" />
                          {rev.comments?.length || 0}
                        </button>
                        <button
                          type="button"
                          onClick={() => openShareModal(rev.movie, rev)}
                          aria-label={`Share ${rev.movie.title} to chat`}
                          className="inline-flex items-center justify-center rounded-full p-1.5 text-zinc-400 transition-colors hover:bg-[#7C5CFF]/20 hover:text-[#C4B5FD]"
                        >
                          <Share2 className="h-4 w-4" />
                        </button>
                      </div>

                      {openCommentReviewId === rev.id && (
                        <div className="mt-3 space-y-2.5 border-t border-white/[0.06] pt-3">
                          {(rev.comments?.length ?? 0) === 0 ? (
                            <p className="text-xs text-zinc-300 md:text-sm">
                              No replies yet. Start the discussion.
                            </p>
                          ) : (
                            rev.comments.map((c) => (
                              <div
                                key={c.id}
                                className="flex items-start gap-2.5 rounded-xl bg-[#0F1014]/70 p-3"
                              >
                                <UserAvatar
                                  src={c.userAvatar}
                                  name={c.userName}
                                  size="xs"
                                  className="shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-zinc-100 md:text-sm">
                                      {c.userName}
                                    </span>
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

                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!replyText.trim()) return;
                              addComment(rev.id, replyText);
                              setReplyText('');
                            }}
                            className="flex gap-2"
                          >
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Write a reply..."
                              aria-label="Write a reply"
                              className="flex-1 rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2 text-sm text-white placeholder-zinc-400 focus:border-[#F5C518]/60 focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={!replyText.trim()}
                              aria-label="Send reply"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5C518] text-[#0F1014] disabled:opacity-40"
                            >
                              <Send className="h-4 w-4" />
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {filteredReviews.length > 0 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={safeReviewsPage <= 1}
                onClick={() =>
                  setCurrentPage((p) => Math.max(1, p - 1))
                }
                className="h-8 rounded-lg border border-white/10 bg-[#181A20] px-3 text-xs font-semibold text-zinc-300 transition-colors hover:text-white disabled:opacity-40 md:text-sm"
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    aria-current={page === safeReviewsPage ? "page" : undefined}
                    className={cn(
                      "h-8 min-w-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors md:text-sm",
                      page === safeReviewsPage
                        ? "border-[#F5C518] bg-[#F5C518] text-black"
                        : "border-white/10 bg-[#181A20] text-zinc-300 hover:text-white"
                    )}
                  >
                    {page}
                  </button>
                )
              )}
              <button
                type="button"
                disabled={safeReviewsPage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="h-8 rounded-lg border border-white/10 bg-[#181A20] px-3 text-xs font-semibold text-zinc-300 transition-colors hover:text-white disabled:opacity-40 md:text-sm"
              >
                Next
              </button>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: WATCHLISTS & FAVOURITES */}
      {activeTab === "watchlist" && (
        <section className="space-y-0 md:space-y-8">
          {/* 1. Favorites Showcase */}
          <div className="border-t border-white/10 py-4 md:py-6">
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <h2 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                Favorites ({favorites.length})
              </h2>
              <div className="flex items-center gap-3">
                {favorites.length > 4 && (
                  <Link
                    href="/profile/favorites"
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-zinc-400 hover:text-[#F4F4F6] md:text-sm"
                  >
                    View All ({favorites.length})
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={openFavoritesModal}
                  className="text-xs font-semibold text-[#F5C518] hover:underline md:text-sm"
                >
                  + Edit Favorites
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 md:grid-cols-4 lg:grid-cols-5 md:gap-4 [&>*:nth-child(n+5)]:hidden md:[&>*:nth-child(n+5)]:block">
              {previewFavorites.map((fav) => {
                const isSeries = fav.media_type === "tv";
                const href = getMediaHref(fav);

                return (
                  <div
                    key={`${fav.media_type ?? "movie"}-${fav.id}`}
                    className="group relative"
                  >
                    <Link href={href} className="block">
                      <MoviePoster
                        movieId={fav.id}
                        title={fav.title}
                        posterPath={fav.poster_path}
                        releaseDate={fav.release_date}
                        size="w500"
                        className="aspect-[2/3] w-full rounded-md md:rounded-xl overflow-hidden bg-[#181A20] border border-white/10 transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </Link>

                    {/* MOVIE / SERIES Badge */}
                    <span
                      className={cn(
                        "hidden md:block pointer-events-none absolute top-2.5 left-2.5 rounded-md px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase backdrop-blur-md",
                        isSeries
                          ? "bg-[#7C5CFF]/90 text-white shadow-sm"
                          : "bg-black/70 text-[#F4F4F6] border border-white/10"
                      )}
                    >
                      {isSeries ? "SERIES" : "MOVIE"}
                    </span>

                    <Link href={href} className="mt-2 hidden md:block">
                      <p className="truncate text-sm font-medium leading-snug text-zinc-100 group-hover:text-[#F5C518]">
                        {fav.title}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
                        <span>{getReleaseYear(fav.release_date)}</span>
                        {fav.vote_average > 0 && (
                          <span className="inline-flex items-center gap-1 text-[#F5C518]">
                            <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                            {fav.vote_average.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </Link>
                  </div>
                );
              })}

              {/* Empty dashed slots up to 6 */}
              {Array.from({
                length: Math.max(0, FAVORITES_PREVIEW_LIMIT - previewFavorites.length),
              }).map((_, idx) => (
                <div key={`empty-fav-${idx}`}>
                  <button
                    type="button"
                    onClick={openFavoritesModal}
                    className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-1.5 rounded-md md:rounded-xl border border-dashed border-white/15 bg-[#181A20]/50 p-2 text-center transition-colors hover:border-[#F5C518]/60 hover:bg-[#181A20]"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5C518]/15 text-[#F5C518]">
                      <Plus className="h-4 w-4" />
                    </span>
                    <span className="hidden text-xs font-semibold text-zinc-400 md:inline">
                      + Pick Favorite
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Personal Watchlist */}
          <div className="border-t border-white/10 py-4 md:py-6">
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <h2 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                Personal Watchlist ({watchlist.length})
              </h2>
              <div className="flex items-center gap-3">
                {watchlist.length > 4 && (
                  <Link
                    href="/profile/watchlist"
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-zinc-400 hover:text-[#F4F4F6] md:text-sm"
                  >
                    View All ({watchlist.length})
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setIsWatchlistModalOpen(true)}
                  className="text-xs font-semibold text-[#F5C518] hover:underline md:text-sm"
                >
                  + Add films
                </button>
              </div>
            </div>
            {watchlist.length === 0 ? (
              <div className="cinesay-card p-8 text-center text-sm text-zinc-400">
                Your watchlist is empty.
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2 md:grid-cols-4 lg:grid-cols-5 md:gap-4 [&>*:nth-child(n+5)]:hidden md:[&>*:nth-child(n+5)]:block">
                {previewWatchlist.map((movie) => {
                  const isSeries = movie.media_type === "tv";
                  const href = getMediaHref(movie);

                  return (
                    <div
                      key={`${movie.media_type ?? "movie"}-${movie.id}`}
                      className="group relative"
                    >
                      <Link href={href} className="block">
                        <MoviePoster
                          movieId={movie.id}
                          title={movie.title}
                          posterPath={movie.poster_path}
                          releaseDate={movie.release_date}
                          size="w500"
                          className="aspect-[2/3] w-full rounded-md md:rounded-xl overflow-hidden bg-[#181A20] border border-white/10 transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </Link>

                      {/* MOVIE / SERIES Badge */}
                      <span
                        className={cn(
                          "hidden md:block pointer-events-none absolute top-2.5 left-2.5 rounded-md px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase backdrop-blur-md",
                          isSeries
                            ? "bg-[#7C5CFF]/90 text-white shadow-sm"
                            : "bg-black/70 text-[#F4F4F6] border border-white/10"
                        )}
                      >
                        {isSeries ? "SERIES" : "MOVIE"}
                      </span>

                      <Link href={href} className="mt-2 hidden md:block">
                        <p className="truncate text-sm font-medium leading-snug text-zinc-100 group-hover:text-[#F5C518]">
                          {movie.title}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
                          <span>{getReleaseYear(movie.release_date)}</span>
                          {movie.vote_average > 0 && (
                            <span className="inline-flex items-center gap-1 text-[#F5C518]">
                              <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                              {movie.vote_average.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: DEDICATED CUSTOM LISTS */}
      {activeTab === "lists" && (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
              Custom Lists ({lists.length})
            </h2>
            <div className="flex items-center gap-2.5">
              <span className="hidden md:inline-flex">
                <ViewModeToggle
                  value={listsViewMode}
                  onChange={setListsViewMode}
                  label="Lists view mode"
                />
              </span>
              <button
                type="button"
                onClick={openCreateListModal}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518] px-3.5 py-1.5 text-xs font-bold text-[#0F1014] shadow-sm transition-colors hover:bg-[#ffd234] md:text-sm"
              >
                <ListPlus className="h-4 w-4" />
                + New List
              </button>
            </div>
          </div>

          {lists.length === 0 ? (
            <div className="cinesay-card p-10 text-center">
              <Layers className="mx-auto mb-2 h-7 w-7 text-zinc-400" />
              <p className="text-base font-semibold text-[#F4F4F6]">
                No custom lists yet
              </p>
              <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                Curate ranked favorites, genre marathons, or weekend queues.
              </p>
              <button
                type="button"
                onClick={openCreateListModal}
                className="mt-4 rounded-full bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0F1014] md:text-sm"
              >
                Create your first list
              </button>
            </div>
          ) : listsViewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
              {lists.map((list) => {
                const extraCount = Math.max(
                  0,
                  list.movies.length - LIST_POSTERS_PREVIEW_LIMIT
                );
                return (
                  <div
                    key={list.id}
                    className="cinesay-card flex flex-col justify-between p-4 transition-colors hover:border-white/15 md:p-5"
                  >
                    <div className="mb-3.5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-bold leading-snug text-white">
                            {list.title}
                          </h3>
                          {list.isRanked && (
                            <span className="rounded-full bg-[#F5C518]/15 px-2.5 py-0.5 text-xs font-semibold text-[#F5C518]">
                              Ranked
                            </span>
                          )}
                        </div>
                        {list.description && (
                          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-400">
                            {list.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/profile/lists/${list.id}`)
                        }
                        className="shrink-0 rounded-full border border-white/10 bg-[#0F1014] px-3 py-1 text-xs font-semibold text-zinc-300 hover:border-[#F5C518]/50 hover:text-[#F5C518]"
                      >
                        {list.movies.length} film{list.movies.length !== 1 ? "s" : ""}
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                      {list.movies
                        .slice(0, LIST_POSTERS_PREVIEW_LIMIT)
                        .map((m, i) => (
                          <Link
                            key={`${m.media_type ?? "movie"}-${m.id}`}
                            href={getMediaHref(m)}
                            className="relative block group"
                          >
                            <MoviePoster
                              movieId={m.id}
                              title={m.title}
                              posterPath={m.poster_path}
                              releaseDate={m.release_date}
                              size="w185"
                              compact
                              className="aspect-[2/3] w-full transition-transform group-hover:scale-[1.03]"
                            />
                            {list.isRanked && (
                              <span className="absolute top-1 left-1 flex h-5 w-5 items-center justify-center rounded-md bg-black/80 text-xs font-bold text-[#F5C518]">
                                {i + 1}
                              </span>
                            )}
                          </Link>
                        ))}
                      {extraCount > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/profile/lists/${list.id}`)
                          }
                          className="flex aspect-[2/3] flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#0F1014]/80 text-sm font-bold text-[#F5C518] hover:border-[#F5C518]/50"
                        >
                          +{extraCount}
                          <span className="text-xs font-medium text-zinc-400">
                            more
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            router.push(`/profile/lists/${list.id}`)
                          }
                          className="hidden aspect-[2/3] flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-[#0F1014]/50 text-xs font-semibold text-zinc-400 hover:border-[#F5C518]/40 hover:text-[#F5C518] sm:flex"
                        >
                          Open
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {lists.map((list) => (
                <button
                  key={list.id}
                  type="button"
                  onClick={() =>
                    router.push(`/profile/lists/${list.id}`)
                  }
                  className="cinesay-card group flex w-full items-center justify-between gap-5 px-4 py-4 text-left transition-colors hover:border-[#F5C518]/40 md:p-5"
                >
                  <div className="flex min-w-0 items-center gap-5">
                    {/* Stacked mini poster preview */}
                    <div className="flex shrink-0 -space-x-4">
                      {list.movies.slice(0, 3).map((m, idx) => (
                        <MoviePoster
                          key={`${m.media_type ?? "movie"}-${m.id}`}
                          movieId={m.id}
                          title={m.title}
                          posterPath={m.poster_path}
                          releaseDate={m.release_date}
                          size="w185"
                          compact
                          className={cn(
                            "w-14 h-20 rounded-lg object-cover border-2 border-[#181A20] shadow-md shrink-0",
                            idx === 0 && "z-30",
                            idx === 1 && "z-20",
                            idx === 2 && "z-10"
                          )}
                        />
                      ))}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-base font-bold leading-snug text-white group-hover:text-[#F5C518] md:text-lg">
                          {list.title}
                        </h3>
                        {list.isRanked && (
                          <span className="rounded-full bg-[#F5C518]/15 px-2.5 py-0.5 text-xs font-semibold text-[#F5C518]">
                            Ranked
                          </span>
                        )}
                      </div>
                      {list.description && (
                        <p className="mt-0.5 truncate text-base text-zinc-300">
                          {list.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 text-xs font-semibold text-zinc-300 group-hover:text-[#F5C518] md:text-sm">
                    <span>
                      {list.movies.length} film{list.movies.length !== 1 ? "s" : ""}
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: STATS */}
      {activeTab === "stats" && (
        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:gap-4">
            <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-4 md:p-5">
              <p className="text-xs text-zinc-300 md:text-sm">Total Films Watched</p>
              <p className="mt-1.5 text-2xl font-extrabold text-white md:text-3xl">
                {stats.totalFilms}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-4 md:p-5">
              <p className="text-xs text-zinc-300 md:text-sm">Average Rating</p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className="text-2xl font-extrabold text-[#F5C518] md:text-3xl">
                  {stats.avgRating.toFixed(2)}
                </span>
                <Star className="h-5 w-5 fill-[#F5C518] text-[#F5C518]" />
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#181A20] col-span-2 p-4 sm:col-span-1 md:p-5">
              <p className="text-xs text-zinc-300 md:text-sm">Saved Watchlist</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#7C5CFF] md:text-3xl">
                {watchlist.length}
              </p>
            </div>
          </div>

          {/* Favorite Genres Bar Chart */}
          <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-4 md:p-5">
            <h2 className="mb-4 text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
              Favorite Genres Breakdown
            </h2>
            {stats.sortedGenres.length === 0 ? (
              <p className="text-base text-zinc-300">
                Log more films to generate your genre chart.
              </p>
            ) : (
              <div className="space-y-3.5">
                {stats.sortedGenres.map(([genre, count]) => {
                  const pct = Math.round((count / stats.maxCount) * 100);
                  return (
                    <div key={genre} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-white">{genre}</span>
                        <span className="text-zinc-300">
                          {count} film{count > 1 ? "s" : ""}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0F1014]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#F5C518]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* View All Collection Modal */}
      <ProfileViewAllModal
        section={viewAllSection}
        onClose={() => setViewAllSection(null)}
        favorites={favorites}
        watchlist={watchlist}
        lists={lists}
        diaryEntries={myReviews}
        writtenReviews={writtenReviews}
        onToggleFavorite={toggleFavorite}
        onToggleWatchlist={toggleWatchlist}
        onOpenEditFavorites={openFavoritesModal}
        onOpenCreateList={openCreateListModal}
        hideWatchlistButton={true}
      />

      <FollowListModal
        isOpen={followModalMode !== null}
        title={
          followModalMode === "followers"
            ? "Followers"
            : `Following (${friends.filter((f) => f.isFollowing).length})`
        }
        users={followModalUsers}
        onClose={() => setFollowModalMode(null)}
      />

      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
      />

      <AvatarLightboxModal
        isOpen={isAvatarPreviewOpen}
        onClose={() => setIsAvatarPreviewOpen(false)}
        src={currentUser.avatarUrl}
        displayName={currentUser.displayName}
        username={currentUser.username}
      />

      {/* Add to Watchlist Search Modal */}
      {isWatchlistModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsWatchlistModalOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="relative z-10 flex w-[95vw] max-w-lg max-h-[88vh] overflow-y-auto flex-col bg-[#181A20] border border-white/10 rounded-3xl p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Add to Watchlist</h2>
              <button
                type="button"
                onClick={() => setIsWatchlistModalOpen(false)}
                aria-label="Close modal"
                className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={watchlistSearch}
                autoFocus
                onChange={(e) => setWatchlistSearch(e.target.value)}
                placeholder="Search movies or shows to add..."
                className="w-full rounded-xl border border-white/10 bg-[#0F1014] py-2.5 pr-9 pl-10 text-sm text-[#F4F4F6] placeholder-zinc-500 focus:border-[#F5C518]/60 focus:outline-none"
              />
              {watchlistSearch && (
                <button
                  type="button"
                  onClick={() => setWatchlistSearch("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9CA3AF] hover:text-[#F4F4F6]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-4 flex-1 space-y-1.5 overflow-y-auto pr-1">
              {watchlistSearchLoading ? (
                <div className="flex items-center justify-center py-8 text-sm text-zinc-400">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#F5C518]" />
                  Searching global movies &amp; series...
                </div>
              ) : watchlistResults.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-400">
                  No titles matched &ldquo;{watchlistSearch}&rdquo;.
                </p>
              ) : (
                sortedWatchlistResults.map((item) => {
                  const inWatchlist = watchlist.some(
                    (w) =>
                      w.id === item.id &&
                      (w.media_type ?? "movie") ===
                        (item.media_type ?? "movie")
                  );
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
                      {inWatchlist ? (
                        <button
                          type="button"
                          onClick={() => toggleWatchlist(item)}
                          aria-label={`Remove ${item.title} from watchlist`}
                          title="Remove from watchlist"
                          className="shrink-0 rounded-lg border border-transparent bg-[#F5C518]/15 px-2.5 py-1 text-xs font-bold text-[#F5C518] hover:bg-red-500/15 hover:text-red-400 hover:border-red-500/30 transition-colors"
                        >
                          In Watchlist ✓
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleWatchlist(item)}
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
          </div>
        </div>
      )}
    </div>
  );
}
