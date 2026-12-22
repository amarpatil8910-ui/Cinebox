"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronRight,
  Layers,
  LayoutGrid,
  List as ListIcon,
  ListPlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Settings,
  Star,
  X,
} from "lucide-react";
import { SegmentedTabs } from "@/components/SegmentedTabs";
import { useCinesay } from "@/context/CinesayContext";
import { MoviePoster } from "@/components/MoviePoster";
import { UserAvatar } from "@/components/UserAvatar";
import { EditProfileModal } from "@/components/EditProfileModal";
import { AvatarLightboxModal } from "@/components/AvatarLightboxModal";
import {
  ProfileModalSection,
  ProfileViewAllModal,
} from "@/components/ProfileViewAllModal";
import { FollowListModal } from "@/components/FollowListModal";
import { getTrendingAll, searchAllMedia } from "@/lib/tmdb";
import { MovieSummary } from "@/types/cinesay";
import { cn, getMediaHref, getReleaseYear } from "@/lib/utils";

type ProfileTab = "watchlist" | "lists";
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

const FAVORITES_PREVIEW_LIMIT = 6;
const WATCHLIST_PREVIEW_LIMIT = 6;
const LIST_POSTERS_PREVIEW_LIMIT = 4;

export default function ProfilePage() {
  const router = useRouter();
  const {
    currentUser,
    friends,
    followers,
    reviews,
    watchlist,
    favorites,
    lists,
    openCreateListModal,
    openFavoritesModal,
    toggleFavorite,
    toggleWatchlist,
  } = useCinesay();

  const [activeTab, setActiveTab] = useState<ProfileTab>("watchlist");
  const [listsViewMode, setListsViewMode] = useState<ViewMode>("list");

  // Mobile (<768px) always uses the clean list layout for Lists
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const applyMobileListView = () => {
      if (media.matches) {
        setListsViewMode("list");
      }
    };
    applyMobileListView();
    media.addEventListener("change", applyMobileListView);
    return () => media.removeEventListener("change", applyMobileListView);
  }, []);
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

  const writtenReviews = useMemo(
    () => myReviews.filter((r) => r.reviewText.trim().length > 0),
    [myReviews]
  );

  const previewFavorites = useMemo(
    () => favorites.slice(0, FAVORITES_PREVIEW_LIMIT),
    [favorites]
  );

  const previewWatchlist = useMemo(
    () => watchlist.slice(0, WATCHLIST_PREVIEW_LIMIT),
    [watchlist]
  );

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-6">
      {/* User Header Card */}
      <section
        className="cinesay-card relative mb-4 rounded-xl p-3.5 md:mb-6 md:p-6"
      >
        <Link
          href="/settings"
          aria-label="Open Settings"
          title="Account & App Settings"
          className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-[#0F1014]/80 text-zinc-400 transition-colors hover:border-[#F5C518]/50 hover:text-[#F5C518]"
        >
          <Settings className="h-4 w-4" />
        </Link>

        <div className="flex items-center gap-3 pr-10 md:justify-between md:pr-12">
          <div className="flex min-w-0 flex-1 items-center gap-3 md:flex-none">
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
                  className="h-14 w-14 ring-2 ring-[#F5C518]/60 transition-all group-hover:ring-[#F5C518] md:h-20 md:w-20"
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
                className="absolute -right-0.5 -bottom-0.5 z-10 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-[#181A20] bg-[#F5C518] text-black shadow-md transition-transform hover:scale-105 md:h-7 md:w-7"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <h1 className="truncate text-base font-bold text-white md:text-2xl md:text-zinc-100">
                  {currentUser.displayName}
                </h1>
                <p className="text-xs text-zinc-400 md:text-sm md:font-medium md:text-[#7C5CFF]">
                  @{currentUser.username}
                </p>
              </div>
              <p className="mt-1 hidden max-w-xl text-sm leading-snug text-zinc-200 line-clamp-2 md:block">
                {currentUser.bio}
              </p>
              {/* Mobile inline stats row (single-row card) */}
              <div className="mt-1.5 flex items-center gap-4 md:hidden">
                <div className="flex items-baseline gap-1">
                  <span className="text-sm font-bold text-white">
                    {myReviews.length}
                  </span>
                  <span className="text-xs text-zinc-400">Films</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFollowModalMode("followers")}
                  className="flex items-baseline gap-1 transition-opacity hover:opacity-80"
                >
                  <span className="text-sm font-bold text-white">
                    {currentUser.followersCount}
                  </span>
                  <span className="text-xs text-zinc-400">Followers</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFollowModalMode("following")}
                  className="flex items-baseline gap-1 transition-opacity hover:opacity-80"
                >
                  <span className="text-sm font-bold text-white">
                    {currentUser.followingCount}
                  </span>
                  <span className="text-xs text-zinc-400">Following</span>
                </button>
              </div>
            </div>
          </div>

          <div className="hidden items-center gap-4 md:flex">
            <div className="text-center">
              <div className="text-base font-bold text-zinc-100 md:text-lg">
                {myReviews.length}
              </div>
              <div className="text-[11px] text-zinc-400 md:text-xs">Films</div>
            </div>
            <div className="h-6 w-px bg-white/10" />
            <button
              type="button"
              onClick={() => setFollowModalMode("followers")}
              className="text-center transition-opacity hover:opacity-80"
            >
              <div className="text-base font-bold text-zinc-100 md:text-lg">
                {currentUser.followersCount}
              </div>
              <div className="text-[11px] text-zinc-400 md:text-xs">Followers</div>
            </button>
            <div className="h-6 w-px bg-white/10" />
            <button
              type="button"
              onClick={() => setFollowModalMode("following")}
              className="text-center transition-opacity hover:opacity-80"
            >
              <div className="text-base font-bold text-zinc-100 md:text-lg">
                {currentUser.followingCount}
              </div>
              <div className="text-[11px] text-zinc-400 md:text-xs">Following</div>
            </button>
          </div>
        </div>
      </section>

      {/* Profile tabs: Watchlist & Favs | Lists */}
      <SegmentedTabs
        tabs={[
          {
            key: "watchlist",
            label: (
              <>
                <Bookmark className="hidden h-4 w-4 shrink-0 md:block" />
                <span className="truncate">
                  <span className="md:hidden">Watchlist &amp; Favs</span>
                  <span className="hidden md:inline">
                    Watchlists &amp; Favourites
                  </span>
                </span>
              </>
            ),
          },
          {
            key: "lists",
            label: (
              <>
                <Layers className="hidden h-4 w-4 shrink-0 md:block" />
                <span className="truncate">Lists</span>
              </>
            ),
          },
        ] as const}
        activeKey={activeTab}
        onChange={(key) => setActiveTab(key as ProfileTab)}
        wrapperClassName="bg-[#181A20] p-0.5 rounded-xl border border-white/[0.07]"
        chipClassName="rounded-[10px] px-3 py-1.5 text-xs"
      />





      {/* TAB 3: WATCHLISTS & FAVOURITES */}
      {activeTab === "watchlist" && (
        <section className="-mx-1 space-y-0 md:mx-0 md:space-y-8">
          {/* 1. Favorites Showcase */}
          <div className="border-t border-white/10 pt-4 pb-5 md:pt-5 md:pb-6">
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

            <div className="grid grid-cols-4 gap-1.5 md:grid-cols-4 lg:grid-cols-5 md:gap-4 [&>*:nth-child(n+5)]:hidden md:[&>*:nth-child(n+5)]:block">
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
          <div className="border-t border-white/10 pt-5 pb-2.5 md:py-6">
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
              <div className="grid grid-cols-4 gap-1.5 md:grid-cols-4 lg:grid-cols-5 md:gap-4 [&>*:nth-child(n+5)]:hidden md:[&>*:nth-child(n+5)]:block">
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
