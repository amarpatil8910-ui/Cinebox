"use client";

import React, { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Bookmark,
  Calendar,
  Check,
  ChevronRight,
  Film,
  Heart,
  Layers,
  LayoutGrid,
  List as ListIcon,
  Lock,
  MessageCircle,
  MessageSquareQuote,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
} from "lucide-react";
import { useCinebox } from "@/context/CineboxContext";
import { TopHeader } from "@/components/TopHeader";
import { MoviePoster } from "@/components/MoviePoster";
import { StarRatingDisplay } from "@/components/StarRating";
import { ReviewCard } from "@/components/ReviewCard";
import { UserAvatar } from "@/components/UserAvatar";
import { FollowActionButton } from "@/components/FollowActionButton";
import { AvatarLightboxModal } from "@/components/AvatarLightboxModal";
import {
  ProfileModalSection,
  ProfileViewAllModal,
} from "@/components/ProfileViewAllModal";
import { FollowListModal } from "@/components/FollowListModal";
import { FRIEND_COLLECTIONS } from "@/lib/mock-data";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { TMDB_GENRE_MAP } from "@/lib/tmdb";
import {
  FollowStatus,
  MovieList,
  MovieSummary,
  ReviewItem,
  UserProfile,
} from "@/types/cinebox";
import {
  calculateDynamicTasteMatch,
  cn,
  formatRelativeTime,
  getMediaHref,
  getReleaseYear,
} from "@/lib/utils";

type ProfileTab = "watchlist" | "reviews" | "lists" | "diary" | "stats";
type ViewMode = "grid" | "list";

const FAVORITES_PREVIEW_LIMIT = 6;
const WATCHLIST_PREVIEW_LIMIT = 6;
const DIARY_PREVIEW_LIMIT = 5;
const REVIEWS_PREVIEW_LIMIT = 5;
const LIST_POSTERS_PREVIEW_LIMIT = 4;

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

interface RemoteFriendData {
  profile: UserProfile;
  favorites: MovieSummary[];
  watchlist: MovieSummary[];
  lists: MovieList[];
  reviews: ReviewItem[];
}

export default function FriendProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const resolvedParams = use(params);
  const rawUsername = decodeURIComponent(resolvedParams.username);
  const router = useRouter();

  const {
    currentUser,
    settings,
    friends,
    reviews,
    favorites: myFavorites,
    watchlist: myWatchlist,
    isInWatchlist,
    toggleWatchlist,
    getFollowStatus,
    toggleFollowFriend,
    simulateAcceptOutgoingRequest,
    toggleLikeReview,
    openShareModal,
  } = useCinebox();

  const [activeTab, setActiveTab] = useState<ProfileTab>("watchlist");
  const [reviewsViewMode, setReviewsViewMode] = useState<ViewMode>("list");
  const [listsViewMode, setListsViewMode] = useState<ViewMode>("list");
  const [revealedSpoilers, setRevealedSpoilers] = useState<
    Record<string, boolean>
  >({});
  const [highlightedReviewId, setHighlightedReviewId] = useState<string | null>(null);
  const [deepLinkedReviewId, setDeepLinkedReviewId] = useState<string | null>(null);
  const appliedReviewParamRef = useRef<string | null>(null);
  const [viewAllSection, setViewAllSection] =
    useState<ProfileModalSection>(null);
  const [followModalMode, setFollowModalMode] = useState<
    "followers" | "following" | null
  >(null);
  const [isAvatarPreviewOpen, setIsAvatarPreviewOpen] = useState(false);
  const [remoteData, setRemoteData] = useState<RemoteFriendData | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);

  // Redirect to /profile if viewing own username
  useEffect(() => {
    if (
      rawUsername.toLowerCase() === currentUser.username.toLowerCase()
    ) {
      router.replace("/profile");
    }
  }, [rawUsername, currentUser.username, router]);

  const localFriend = useMemo(
    () =>
      friends.find(
        (f) => f.username.toLowerCase() === rawUsername.toLowerCase()
      ) || null,
    [friends, rawUsername]
  );

  // Query Supabase if configured and user isn't purely local or to hydrate live data
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    queueMicrotask(() => setLoadingRemote(true));

    async function fetchRemoteProfile() {
      if (!supabase) return;
      const { data: profileRow } = await supabase
        .from("profiles")
        .select("*")
        .ilike("username", rawUsername)
        .maybeSingle();

      if (!profileRow || !active) {
        if (active) setLoadingRemote(false);
        return;
      }

      const [
        { data: revRows },
        { data: listRows },
        { data: wlRows },
        { count: followersCnt },
        { count: followingCnt },
        { data: isFollowingRow },
        { data: followReqRow },
      ] = await Promise.all([
        supabase
          .from("reviews")
          .select("*")
          .eq("user_id", profileRow.id)
          .order("watched_date", { ascending: false }),
        supabase
          .from("custom_lists")
          .select("*")
          .eq("user_id", profileRow.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("watchlist")
          .select("*")
          .eq("user_id", profileRow.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("friendships")
          .select("*", { count: "exact", head: true })
          .eq("following_id", profileRow.id),
        supabase
          .from("friendships")
          .select("*", { count: "exact", head: true })
          .eq("follower_id", profileRow.id),
        supabase
          .from("friendships")
          .select("id")
          .eq("follower_id", currentUser.id)
          .eq("following_id", profileRow.id)
          .maybeSingle(),
        supabase
          .from("follows")
          .select("status")
          .eq("follower_id", currentUser.id)
          .eq("following_id", profileRow.id)
          .maybeSingle(),
      ]);

      if (!active) return;

      const resolvedStatus: FollowStatus =
        followReqRow?.status === "accepted"
          ? "following"
          : followReqRow?.status === "pending"
            ? "requested"
            : isFollowingRow
              ? "following"
              : "none";

      const remoteProfile: UserProfile = {
        id: profileRow.id,
        username: profileRow.username,
        displayName: profileRow.display_name || profileRow.username,
        avatarUrl: profileRow.avatar_url || "",
        bio: profileRow.bio || "",
        followersCount: followersCnt ?? 0,
        followingCount: followingCnt ?? 0,
        favoriteGenres: profileRow.favorite_genres || [],
        followStatus: resolvedStatus,
        isFollowing: resolvedStatus === "following",
      };

      const mappedReviews: ReviewItem[] = (revRows || []).map((r) => ({
        id: r.id,
        userId: r.user_id,
        user: remoteProfile,
        movie: {
          id: r.tmdb_movie_id,
          title: r.movie_title,
          overview: "",
          poster_path: r.movie_poster_path,
          backdrop_path: r.movie_backdrop_path,
          release_date: r.movie_release_date || "",
          vote_average: Number(r.movie_vote_average || 0),
          genre_ids: r.movie_genre_ids || [],
        },
        rating: Number(r.rating),
        tags: r.tags || undefined,
        reviewText: r.review_text || "",
        watchedDate: r.watched_date,
        isRewatch: Boolean(r.is_rewatch),
        hasSpoiler: Boolean(r.has_spoiler),
        likesCount: r.likes_count ?? 0,
        isLiked: false,
        comments: [],
        createdAt: r.created_at,
      }));

      const mappedWatchlist: MovieSummary[] = (wlRows || []).map((w) => ({
        id: w.tmdb_movie_id,
        title: w.movie_title,
        poster_path: w.movie_poster_path,
        backdrop_path: w.movie_backdrop_path,
        release_date: w.movie_release_date || "",
        vote_average: Number(w.movie_vote_average || 0),
        overview: w.movie_overview || "",
      }));

      const mappedLists: MovieList[] = (listRows || []).map((l) => ({
        id: l.id,
        userId: l.user_id,
        title: l.title,
        description: l.description || "",
        isRanked: Boolean(l.is_ranked),
        movies: l.movies || [],
        createdAt: l.created_at,
      }));

      setRemoteData({
        profile: remoteProfile,
        favorites: Array.isArray(profileRow.favorites) ? profileRow.favorites : [],
        watchlist: mappedWatchlist,
        lists: mappedLists,
        reviews: mappedReviews,
      });
      setLoadingRemote(false);
    }

    fetchRemoteProfile();

    return () => {
      active = false;
    };
  }, [rawUsername, currentUser.id]);

  const friendProfile = remoteData?.profile ?? localFriend;

  const friendFavorites = useMemo(() => {
    if (remoteData) return remoteData.favorites;
    if (!localFriend) return [];
    return FRIEND_COLLECTIONS[localFriend.id]?.favorites ?? [];
  }, [remoteData, localFriend]);

  const friendWatchlist = useMemo(() => {
    if (remoteData) return remoteData.watchlist;
    if (!localFriend) return [];
    return FRIEND_COLLECTIONS[localFriend.id]?.watchlist ?? [];
  }, [remoteData, localFriend]);

  const friendLists = useMemo(() => {
    if (remoteData) return remoteData.lists;
    if (!localFriend) return [];
    return FRIEND_COLLECTIONS[localFriend.id]?.lists ?? [];
  }, [remoteData, localFriend]);

  const friendReviews = useMemo(() => {
    if (remoteData) return remoteData.reviews;
    if (!localFriend) return [];
    return reviews
      .filter((r) => r.userId === localFriend.id)
      .sort(
        (a, b) =>
          new Date(b.watchedDate).getTime() - new Date(a.watchedDate).getTime()
      );
  }, [remoteData, localFriend, reviews]);

  const myTitleIds = useMemo(
    () => [
      ...myFavorites.map((m) => m.id),
      ...myWatchlist.map((m) => m.id),
      ...reviews.filter((r) => r.userId === currentUser.id).map((r) => r.movie.id),
    ],
    [myFavorites, myWatchlist, reviews, currentUser.id]
  );

  const friendTitleIds = useMemo(
    () => [
      ...friendFavorites.map((m) => m.id),
      ...friendWatchlist.map((m) => m.id),
      ...friendReviews.map((r) => r.movie.id),
    ],
    [friendFavorites, friendWatchlist, friendReviews]
  );

  const tasteMatch = useMemo(() => {
    if (!friendProfile) return 80;
    return calculateDynamicTasteMatch({
      myGenres: currentUser.favoriteGenres,
      friendGenres: friendProfile.favoriteGenres,
      myTitleIds,
      friendTitleIds,
      fallbackScore: friendProfile.tasteMatch,
    });
  }, [friendProfile, currentUser.favoriteGenres, myTitleIds, friendTitleIds]);

  const writtenReviews = useMemo(
    () => friendReviews.filter((r) => r.reviewText.trim().length > 0),
    [friendReviews]
  );

  const previewFavorites = useMemo(
    () => friendFavorites.slice(0, FAVORITES_PREVIEW_LIMIT),
    [friendFavorites]
  );

  const previewWatchlist = useMemo(
    () => friendWatchlist.slice(0, WATCHLIST_PREVIEW_LIMIT),
    [friendWatchlist]
  );

  const previewReviews = useMemo(
    () => writtenReviews.slice(0, REVIEWS_PREVIEW_LIMIT),
    [writtenReviews]
  );

  // Deep-linked reviews bypass the preview slice so the target card renders
  const visibleReviews = deepLinkedReviewId ? writtenReviews : previewReviews;

  // Deep link from a shared review in Messages: ?tab=reviews&reviewId=<id>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "reviews") setActiveTab("reviews");
    const reviewId = params.get("reviewId");
    if (!reviewId || appliedReviewParamRef.current === reviewId) return;
    const exists = writtenReviews.some((r) => r.id === reviewId);
    if (!exists) return;
    appliedReviewParamRef.current = reviewId;
    setActiveTab("reviews");
    setDeepLinkedReviewId(reviewId);
    setHighlightedReviewId(reviewId);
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
  }, [highlightedReviewId, activeTab]);

  const previewDiary = useMemo(
    () => friendReviews.slice(0, DIARY_PREVIEW_LIMIT),
    [friendReviews]
  );

  const diaryByMonth = useMemo(() => {
    const groups: Record<string, ReviewItem[]> = {};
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

  // Stats + Rating Distribution
  const stats = useMemo(() => {
    const totalFilms = friendReviews.length;
    const avgRating =
      totalFilms > 0
        ? friendReviews.reduce((acc, r) => acc + r.rating, 0) / totalFilms
        : 0;

    const genreCounts: Record<string, number> = {};
    const ratingBuckets: Array<{ label: string; count: number }> = [
      { label: "5★", count: 0 },
      { label: "4–4.5★", count: 0 },
      { label: "3–3.5★", count: 0 },
      { label: "≤2.5★", count: 0 },
    ];

    for (const rev of friendReviews) {
      if (rev.rating >= 5) ratingBuckets[0].count += 1;
      else if (rev.rating >= 4) ratingBuckets[1].count += 1;
      else if (rev.rating >= 3) ratingBuckets[2].count += 1;
      else ratingBuckets[3].count += 1;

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

    const maxGenreCount = sortedGenres[0]?.[1] || 1;
    const maxRatingBucket = Math.max(...ratingBuckets.map((b) => b.count), 1);

    return {
      totalFilms,
      avgRating,
      sortedGenres,
      maxGenreCount,
      ratingBuckets,
      maxRatingBucket,
    };
  }, [friendReviews]);

  const effectiveFollowStatus: FollowStatus = useMemo(() => {
    if (!friendProfile) return "none";
    if (localFriend) return getFollowStatus(localFriend.id);
    return (
      friendProfile.followStatus ??
      (friendProfile.isFollowing ? "following" : "none")
    );
  }, [friendProfile, localFriend, getFollowStatus]);

  const isMessagingUnlocked = effectiveFollowStatus === "following";

  const modalUsers = useMemo(() => {
    if (!friendProfile) return [];
    const others = friends.filter((f) => f.id !== friendProfile.id);
    if (followModalMode === "followers") {
      return effectiveFollowStatus === "following"
        ? [currentUser, ...others]
        : others;
    }
    return others.slice(0, 4);
  }, [friendProfile, friends, followModalMode, currentUser, effectiveFollowStatus]);

  if (loadingRemote && !friendProfile) {
    return (
      <div className="space-y-6 pt-2">
        <div className="h-40 animate-pulse rounded-2xl bg-[#181A20]" />
        <div className="h-12 w-2/3 animate-pulse rounded-full bg-[#181A20]" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] animate-pulse rounded-xl bg-[#181A20]"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!friendProfile) {
    return (
      <div>
        <TopHeader subtitle="User Not Found" />
        <div className="cinebox-card flex flex-col items-center justify-center p-12 text-center">
          <Film className="mb-3 h-8 w-8 text-zinc-400" />
          <h1 className="text-xl font-bold text-[#F4F4F6] md:text-2xl">
            @{rawUsername} not found
          </h1>
          <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-zinc-400">
            We couldn&apos;t find a Cinebox profile with that username.
          </p>
          <Link
            href="/explore"
            className="mt-4 rounded-full bg-[#F5C518] px-5 py-2 text-xs font-bold text-[#0F1014] md:text-sm"
          >
            Discover Friends in Explore
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <TopHeader subtitle={`@${friendProfile.username}`} />

      <div className="mb-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#181A20] px-4 py-2 text-xs font-semibold text-[#F4F4F6] hover:border-white/25 md:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      </div>

      {/* Friend Profile Header Card */}
      <section className="cinebox-card mb-6 rounded-xl p-3.5 sm:p-5">
        <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 sm:items-center">
            <button
              type="button"
              onClick={() => setIsAvatarPreviewOpen(true)}
              aria-label={`View ${friendProfile.displayName}'s profile photo`}
              title="Click to enlarge profile photo"
              className="group relative shrink-0 cursor-pointer rounded-full transition-transform hover:scale-[1.03] focus:outline-none"
            >
              <UserAvatar
                src={friendProfile.avatarUrl}
                name={friendProfile.displayName}
                size="xl"
                className="h-16 w-16 ring-2 ring-[#7C5CFF]/60 transition-all group-hover:ring-[#F5C518] sm:h-20 sm:w-20"
              />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-zinc-100 md:text-2xl">
                  {friendProfile.displayName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/15 px-2.5 py-0.5 text-xs font-bold text-[#F5C518]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {tasteMatch}% Taste Match
                </span>
              </div>
              <p className="text-xs font-medium text-[#7C5CFF] md:text-sm">
                @{friendProfile.username}
              </p>
              {friendProfile.bio && (
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-zinc-200 md:text-[15px]">
                  {friendProfile.bio}
                </p>
              )}

              {/* Primary Social Controls: Follow + Message */}
              <div className="mt-3.5 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <FollowActionButton
                    status={effectiveFollowStatus}
                    size="md"
                    onClick={() => toggleFollowFriend(friendProfile.id)}
                  />

                  {isMessagingUnlocked ? (
                    <Link
                      href={`/social?friend=${encodeURIComponent(friendProfile.username)}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#7C5CFF]/50 bg-[#7C5CFF]/20 px-4 py-2 text-xs font-semibold text-[#C4B5FD] transition-colors hover:bg-[#7C5CFF]/30 md:text-sm"
                    >
                      <MessageCircle className="h-4 w-4 text-[#7C5CFF]" />
                      Message
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title="Follow request must be accepted before messaging"
                      className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-white/10 bg-[#0F1014]/70 px-4 py-2 text-xs font-semibold text-zinc-300 md:text-sm"
                    >
                      <Lock className="h-4 w-4" />
                      Message
                    </button>
                  )}

                  {effectiveFollowStatus === "requested" && localFriend && (
                    <button
                      type="button"
                      onClick={() => simulateAcceptOutgoingRequest(friendProfile.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#F5C518]/30 bg-[#F5C518]/10 px-3 py-1.5 text-xs font-semibold text-[#F5C518] transition-colors hover:bg-[#F5C518]/20"
                    >
                      Demo: Simulate Accept
                    </button>
                  )}
                </div>

                {!isMessagingUnlocked && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-zinc-300 md:text-sm">
                    <Lock className="h-3.5 w-3.5 text-[#7C5CFF]" />
                    Follow request must be accepted before messaging
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Counts: Films, Followers, Following */}
          <div className="flex items-center gap-5 border-t border-white/[0.06] pt-4 lg:border-t-0 lg:pt-0">
            <button
              type="button"
              onClick={() => setActiveTab("diary")}
              className="text-center transition-opacity hover:opacity-80"
            >
              <div className="text-xl font-bold text-white">
                {friendReviews.length}
              </div>
              <div className="text-xs text-zinc-300 md:text-sm">Films</div>
            </button>
            <div className="h-7 w-px bg-white/10" />
            <button
              type="button"
              onClick={() => setFollowModalMode("followers")}
              className="text-center transition-opacity hover:opacity-80"
            >
              <div className="text-xl font-bold text-white">
                {friendProfile.followersCount}
              </div>
              <div className="text-xs text-zinc-300 md:text-sm">Followers</div>
            </button>
            <div className="h-7 w-px bg-white/10" />
            <button
              type="button"
              onClick={() => setFollowModalMode("following")}
              className="text-center transition-opacity hover:opacity-80"
            >
              <div className="text-xl font-bold text-white">
                {friendProfile.followingCount}
              </div>
              <div className="text-xs text-zinc-300 md:text-sm">Following</div>
            </button>
          </div>
        </div>
      </section>

      {/* 5 Profile Sub-Tabs (Exact Same Order & Default as Own Profile) */}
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

      {/* TAB 1 (DEFAULT): WATCHLISTS & FAVOURITES */}
      {activeTab === "watchlist" && (
        <section className="space-y-8">
          {/* THEIR FAVORITES (6-card preview row) */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <h2 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                Their Favorites ({friendFavorites.length})
              </h2>
              {friendFavorites.length > FAVORITES_PREVIEW_LIMIT && (
                <button
                  type="button"
                  onClick={() => setViewAllSection({ type: "favorites" })}
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-zinc-400 hover:text-[#F4F4F6] md:text-sm"
                >
                  View All ({friendFavorites.length})
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {friendFavorites.length === 0 ? (
              <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-8 text-center text-sm text-zinc-400">
                No favorites added yet.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {previewFavorites.map((fav) => {
                  const savedToMine = isInWatchlist(fav.id);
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
                          className="aspect-[2/3] w-full rounded-xl overflow-hidden bg-[#181A20] border border-white/[0.07] transition-transform duration-300 group-hover:scale-[1.03]"
                        />

                        {/* MOVIE / SERIES Badge */}
                        <span
                          className={cn(
                            "pointer-events-none absolute top-2.5 left-2.5 rounded-md px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase backdrop-blur-md",
                            isSeries
                              ? "bg-[#7C5CFF]/90 text-white shadow-sm"
                              : "bg-black/70 text-[#F4F4F6] border border-white/10"
                          )}
                        >
                          {isSeries ? "SERIES" : "MOVIE"}
                        </span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => toggleWatchlist(fav)}
                        title={
                          savedToMine
                            ? "In your Watchlist"
                            : "Add to your Watchlist"
                        }
                        aria-label={
                          savedToMine
                            ? `Remove ${fav.title} from your watchlist`
                            : `Add ${fav.title} to your watchlist`
                        }
                        className={cn(
                          "absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-all",
                          savedToMine
                            ? "bg-[#F5C518] text-[#0F1014]"
                            : "bg-black/60 text-white/85 opacity-90 hover:bg-black/85"
                        )}
                      >
                        {savedToMine ? (
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>

                      <Link href={href} className="mt-2 block">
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
              </div>
            )}
          </div>

          {/* THEIR PERSONAL WATCHLIST (6-card preview row) */}
          <div>
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <h2 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                Their Personal Watchlist ({friendWatchlist.length})
              </h2>
              {friendWatchlist.length > WATCHLIST_PREVIEW_LIMIT && (
                <button
                  type="button"
                  onClick={() => setViewAllSection({ type: "watchlist" })}
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#F5C518] hover:underline md:text-sm"
                >
                  View All ({friendWatchlist.length})
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {friendWatchlist.length === 0 ? (
              <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-8 text-center text-sm text-zinc-400">
                Their watchlist is empty.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {previewWatchlist.map((movie) => {
                  const savedToMine = isInWatchlist(movie.id);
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
                          className="aspect-[2/3] w-full rounded-xl overflow-hidden bg-[#181A20] border border-white/[0.07] transition-transform duration-300 group-hover:scale-[1.03]"
                        />

                        {/* MOVIE / SERIES Badge */}
                        <span
                          className={cn(
                            "pointer-events-none absolute top-2.5 left-2.5 rounded-md px-1.5 py-0.5 text-xs font-bold tracking-wider uppercase backdrop-blur-md",
                            isSeries
                              ? "bg-[#7C5CFF]/90 text-white shadow-sm"
                              : "bg-black/70 text-[#F4F4F6] border border-white/10"
                          )}
                        >
                          {isSeries ? "SERIES" : "MOVIE"}
                        </span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => toggleWatchlist(movie)}
                        title={
                          savedToMine
                            ? "In your Watchlist"
                            : "Add to your Watchlist"
                        }
                        aria-label={
                          savedToMine
                            ? `Remove ${movie.title} from your watchlist`
                            : `Add ${movie.title} to your watchlist`
                        }
                        className={cn(
                          "absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-all",
                          savedToMine
                            ? "bg-[#F5C518] text-[#0F1014]"
                            : "bg-black/60 text-white/85 opacity-90 hover:bg-black/85"
                        )}
                      >
                        {savedToMine ? (
                          <Check className="h-4 w-4" strokeWidth={2.5} />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>

                      <Link href={href} className="mt-2 block">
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

      {/* TAB 2: REVIEWS */}
      {activeTab === "reviews" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
              Reviews ({visibleReviews.length} of {writtenReviews.length})
            </span>
            <div className="flex items-center gap-2.5">
              {writtenReviews.length > REVIEWS_PREVIEW_LIMIT && (
                <button
                  type="button"
                  onClick={() => setViewAllSection({ type: "reviews" })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5C518] hover:underline md:text-sm"
                >
                  View All ({writtenReviews.length})
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
              <ViewModeToggle
                value={reviewsViewMode}
                onChange={setReviewsViewMode}
                label="Friend reviews view mode"
              />
            </div>
          </div>

          {visibleReviews.length === 0 ? (
            <div className="cinebox-card p-10 text-center text-sm text-zinc-400">
              {friendProfile.displayName} hasn&apos;t written any reviews yet.
            </div>
          ) : reviewsViewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
              {visibleReviews.map((rev) => (
                <ReviewCard
                  key={rev.id}
                  review={rev}
                  id={`review-${rev.id}`}
                  highlighted={highlightedReviewId === rev.id}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {visibleReviews.map((rev) => {
                const blurred =
                  rev.hasSpoiler &&
                  settings.defaultSpoilerProtection &&
                  !revealedSpoilers[rev.id];

                return (
                  <article
                    key={rev.id}
                    id={`review-${rev.id}`}
                    className={cn(
                      "cinebox-card flex items-start gap-4 rounded-xl p-4 transition-colors hover:border-white/15 md:p-5",
                      highlightedReviewId === rev.id && "ring-2 ring-[#F5C518]"
                    )}
                  >
                    <Link href={getMediaHref(rev.movie)} className="shrink-0">
                      <MoviePoster
                        movieId={rev.movie.id}
                        title={rev.movie.title}
                        posterPath={rev.movie.poster_path}
                        releaseDate={rev.movie.release_date}
                        size="w185"
                        compact
                        className="aspect-[2/3] h-auto w-16 rounded-xl sm:w-20"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex items-center justify-between gap-3">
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
                            onClick={() => openShareModal(rev.movie, rev)}
                            aria-label={`Share ${rev.movie.title} to chat`}
                            className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-0.5 font-medium text-zinc-400 transition-colors hover:bg-[#7C5CFF]/20 hover:text-[#C4B5FD]"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            <span className="hidden md:inline">Share</span>
                          </button>
                        </div>
                      </div>

                      <div className="mb-2.5 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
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

                      <p
                        onClick={() => {
                          if (blurred) {
                            setRevealedSpoilers((prev) => ({
                              ...prev,
                              [rev.id]: true,
                            }));
                          }
                        }}
                        className={cn(
                          "line-clamp-3 text-sm leading-[1.65] text-zinc-200 md:text-[15px]",
                          blurred && "cursor-pointer blur-sm select-none"
                        )}
                      >
                        {rev.reviewText}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: LISTS */}
      {activeTab === "lists" && (
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
              Custom Lists ({friendLists.length})
            </h2>
            <ViewModeToggle
              value={listsViewMode}
              onChange={setListsViewMode}
              label="Friend lists view mode"
            />
          </div>

          {friendLists.length === 0 ? (
            <div className="cinebox-card p-10 text-center">
              <Layers className="mx-auto mb-2 h-7 w-7 text-zinc-400" />
              <p className="text-base font-semibold text-[#F4F4F6]">
                No public lists yet
              </p>
            </div>
          ) : listsViewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
              {friendLists.map((list) => {
                const extraCount = Math.max(
                  0,
                  list.movies.length - LIST_POSTERS_PREVIEW_LIMIT
                );
                return (
                  <div
                    key={list.id}
                    className="cinebox-card flex flex-col justify-between p-4 transition-colors hover:border-white/15 md:p-5"
                  >
                    <div className="mb-3.5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-bold leading-snug text-white md:text-lg">
                            {list.title}
                          </h3>
                          {list.isRanked && (
                            <span className="rounded-full bg-[#F5C518]/15 px-2.5 py-0.5 text-xs font-semibold text-[#F5C518]">
                              Ranked
                            </span>
                          )}
                        </div>
                        {list.description && (
                          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-zinc-400">
                            {list.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setViewAllSection({ type: "lists", focusListId: list.id })
                        }
                        className="shrink-0 rounded-full border border-white/10 bg-[#0F1014] px-3 py-1 text-xs font-semibold text-zinc-300 hover:border-[#F5C518]/50 hover:text-[#F5C518]"
                      >
                        {list.movies.length} film
                        {list.movies.length !== 1 ? "s" : ""}
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
                      {list.movies
                        .slice(0, LIST_POSTERS_PREVIEW_LIMIT)
                        .map((m, i) => (
                          <Link
                            key={`${m.media_type ?? "movie"}-${m.id}`}
                            href={getMediaHref(m)}
                            className="group relative block"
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
                            setViewAllSection({ type: "lists", focusListId: list.id })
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
                            setViewAllSection({ type: "lists", focusListId: list.id })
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
              {friendLists.map((list) => (
                <button
                  key={list.id}
                  type="button"
                  onClick={() =>
                    setViewAllSection({ type: "lists", focusListId: list.id })
                  }
                  className="cinebox-card group flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:border-[#F5C518]/40 md:p-5"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex shrink-0 -space-x-3">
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
                            "h-14 w-10 ring-2 ring-[#181A20]",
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
                      {list.movies.length} film
                      {list.movies.length !== 1 ? "s" : ""}
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: DIARY */}
      {activeTab === "diary" && (
        <section className="space-y-4">
          {friendReviews.length > 0 && (
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                Recent Logs ({previewDiary.length} of {friendReviews.length})
              </span>
              {friendReviews.length > DIARY_PREVIEW_LIMIT && (
                <button
                  type="button"
                  onClick={() => setViewAllSection({ type: "diary" })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F5C518] hover:underline md:text-sm"
                >
                  View All ({friendReviews.length})
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {diaryByMonth.length === 0 ? (
            <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-10 text-center text-sm text-zinc-400">
              No watch logs yet.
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
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-300 md:text-sm">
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

      {/* TAB 5: STATS */}
      {activeTab === "stats" && (
        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:gap-4">
            <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-4 md:p-5">
              <p className="text-xs text-zinc-300 md:text-sm">Total Titles Logged</p>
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
              <p className="text-xs text-zinc-300 md:text-sm">Taste Match</p>
              <p className="mt-1.5 text-2xl font-extrabold text-[#7C5CFF] md:text-3xl">
                {tasteMatch}%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            {/* Top Genres */}
            <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-4 md:p-5">
              <h2 className="mb-4 text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                Top Genres
              </h2>
              {stats.sortedGenres.length === 0 ? (
                <p className="text-base text-zinc-300">
                  Not enough logged titles yet.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {stats.sortedGenres.map(([genre, count]) => {
                    const pct = Math.round((count / stats.maxGenreCount) * 100);
                    return (
                      <div key={genre} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-white">
                            {genre}
                          </span>
                          <span className="text-zinc-300">
                            {count} title{count > 1 ? "s" : ""}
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

            {/* Rating Distribution */}
            <div className="rounded-xl border border-white/[0.07] bg-[#181A20] p-4 md:p-5">
              <h2 className="mb-4 text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                Rating Distribution
              </h2>
              <div className="space-y-3.5">
                {stats.ratingBuckets.map((bucket) => {
                  const pct = Math.round(
                    (bucket.count / stats.maxRatingBucket) * 100
                  );
                  return (
                    <div key={bucket.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-[#F5C518]">
                          {bucket.label}
                        </span>
                        <span className="text-zinc-300">{bucket.count}</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0F1014]">
                        <div
                          className="h-full rounded-full bg-[#F5C518]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Read-Only View All Modal (with quick + Watchlist per item) */}
      <ProfileViewAllModal
        readOnly
        section={viewAllSection}
        onClose={() => setViewAllSection(null)}
        favorites={friendFavorites}
        watchlist={friendWatchlist}
        lists={friendLists}
        diaryEntries={friendReviews}
        writtenReviews={writtenReviews}
        onToggleWatchlist={toggleWatchlist}
        isInOwnWatchlist={isInWatchlist}
      />

      {/* Followers / Following Modal */}
      <FollowListModal
        isOpen={followModalMode !== null}
        title={
          followModalMode === "followers"
            ? `${friendProfile.displayName}'s Followers`
            : `${friendProfile.displayName} Following`
        }
        users={modalUsers}
        onClose={() => setFollowModalMode(null)}
      />

      <AvatarLightboxModal
        isOpen={isAvatarPreviewOpen}
        onClose={() => setIsAvatarPreviewOpen(false)}
        src={friendProfile.avatarUrl}
        displayName={friendProfile.displayName}
        username={friendProfile.username}
      />
    </div>
  );
}
