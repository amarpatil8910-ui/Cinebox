"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Heart,
  MessageSquare,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { UserAvatar } from "@/components/UserAvatar";
import { MoviePoster } from "@/components/MoviePoster";
import { FollowActionButton } from "@/components/FollowActionButton";
import {
  cn,
  formatRelativeTime,
  getMediaHref,
  getUserHref,
} from "@/lib/utils";

export function NotificationsDrawer() {
  const {
    currentUser,
    friends,
    incomingRequests,
    activityNotifications,
    unreadNotificationsCount,
    isNotificationsOpen,
    closeNotificationsDrawer,
    acceptIncomingRequest,
    declineIncomingRequest,
    getFollowStatus,
    toggleFollowFriend,
    searchUsers,
  } = useCinesay();

  const [friendSearch, setFriendSearch] = useState("");
  const [searchedPeople, setSearchedPeople] = useState<
    Awaited<ReturnType<typeof searchUsers>> | null
  >(null);

  // Live Supabase profiles search (debounced) by name / @username;
  // falls back to the already-loaded people list when the query is empty.
  useEffect(() => {
    const q = friendSearch.trim();
    if (!q) {
      queueMicrotask(() => setSearchedPeople(null));
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const results = await searchUsers(q);
      if (!cancelled) setSearchedPeople(results);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [friendSearch, searchUsers]);

  const filteredPeople = searchedPeople ?? friends;

  return (
    <AnimatePresence>
      {isNotificationsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeNotificationsDrawer}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Slide-over panel (desktop) / full-height drawer (mobile) */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Activity and Notifications"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full flex-col border-l border-white/10 bg-[#181A20] shadow-2xl md:max-w-lg"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5C518]/15 text-[#F5C518]">
                  <Bell className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold tracking-tight text-white">
                      Activity
                    </h2>
                    {unreadNotificationsCount > 0 && (
                      <span className="rounded-full bg-[#F5C518] px-2 py-0.5 text-xs font-extrabold text-[#0F1014]">
                        {unreadNotificationsCount}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-300">
                    Requests, likes &amp; people to follow
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeNotificationsDrawer}
                aria-label="Close notifications"
                className="rounded-full bg-white/5 p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body: 3 Instagram-Style Sections */}
            <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
              {/* SECTION 1 — FOLLOW REQUESTS */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#F5C518]" />
                  <h3 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                    Follow Requests ({incomingRequests.length})
                  </h3>
                </div>

                {incomingRequests.length === 0 ? (
                  <div className="rounded-2xl border border-white/[0.06] bg-[#0F1014]/70 p-4 text-sm text-zinc-300">
                    All caught up — no pending follow requests.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {incomingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5C518]/20 bg-[#0F1014]/85 p-3.5"
                      >
                        <Link
                          href={getUserHref(req.user.username, currentUser.username)}
                          onClick={closeNotificationsDrawer}
                          className="group flex min-w-0 flex-1 items-center gap-3"
                        >
                          <UserAvatar
                            src={req.user.avatarUrl}
                            name={req.user.displayName}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-base font-bold text-white group-hover:text-[#F5C518]">
                                {req.user.displayName}
                              </span>
                              {typeof req.user.tasteMatch === "number" && (
                                <span className="rounded-full bg-[#7C5CFF]/20 px-2 py-0.5 text-xs font-semibold text-[#C4B5FD]">
                                  {req.user.tasteMatch}% Match
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-zinc-300">
                              @{req.user.username} • {formatRelativeTime(req.createdAt)}
                            </p>
                          </div>
                        </Link>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void acceptIncomingRequest(req.id)}
                            className="rounded-full bg-[#F5C518] px-3.5 py-1.5 text-xs font-bold text-[#0F1014] shadow-sm transition-colors hover:bg-[#ffd234]"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => void declineIncomingRequest(req.id)}
                            className="rounded-full border border-white/10 bg-[#181A20] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-rose-400/40 hover:text-rose-300"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* SECTION 2 — ACTIVITY & LIKES */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Heart className="h-4 w-4 text-rose-400" />
                  <h3 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                    Activity &amp; Likes
                  </h3>
                </div>

                {activityNotifications.length === 0 ? (
                  <div className="rounded-2xl border border-white/[0.06] bg-[#0F1014]/70 p-4 text-sm text-zinc-300">
                    No recent likes or comments yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {activityNotifications.map((item) => {
                      const profileHref = getUserHref(
                        item.actor.username,
                        currentUser.username
                      );
                      const movieHref = item.movie
                        ? getMediaHref(item.movie)
                        : "#";
                      return (
                        <div
                          key={item.id}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition-colors",
                            item.read
                              ? "border-white/[0.06] bg-[#0F1014]/65"
                              : "border-[#F5C518]/30 bg-[#F5C518]/[0.06]"
                          )}
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <Link
                              href={profileHref}
                              onClick={closeNotificationsDrawer}
                              className="relative shrink-0"
                            >
                              <UserAvatar
                                src={item.actor.avatarUrl}
                                name={item.actor.displayName}
                                size="md"
                              />
                              <span
                                className={cn(
                                  "absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-[#181A20]",
                                  item.type === "like" &&
                                    "bg-rose-500 text-white",
                                  item.type === "comment" &&
                                    "bg-[#7C5CFF] text-white",
                                  item.type === "follow_request" &&
                                    "bg-[#F5C518] text-[#0F1014]",
                                  item.type === "follow_accepted" &&
                                    "bg-emerald-500 text-white"
                                )}
                              >
                                {item.type === "like" ? (
                                  <Heart className="h-2.5 w-2.5 fill-white" />
                                ) : item.type === "comment" ? (
                                  <MessageSquare className="h-2.5 w-2.5" />
                                ) : (
                                  <UserCheck className="h-2.5 w-2.5" />
                                )}
                              </span>
                            </Link>

                            <div className="min-w-0 flex-1">
                              <p className="text-sm leading-relaxed text-zinc-100">
                                <Link
                                  href={profileHref}
                                  onClick={closeNotificationsDrawer}
                                  className="font-bold text-white hover:text-[#F5C518]"
                                >
                                  {item.actor.displayName}
                                </Link>{" "}
                                {item.type === "follow_request" &&
                                  "sent you a follow request."}
                                {item.type === "follow_accepted" &&
                                  "accepted your follow request."}
                                {item.type === "like" && item.movie && (
                                  <>
                                    liked your review of{" "}
                                    <Link
                                      href={movieHref}
                                      onClick={closeNotificationsDrawer}
                                      className="font-bold text-white hover:text-[#F5C518]"
                                    >
                                      {item.movie.title}
                                    </Link>
                                  </>
                                )}
                                {item.type === "comment" && item.movie && (
                                  <>
                                    commented on your review of{" "}
                                    <Link
                                      href={movieHref}
                                      onClick={closeNotificationsDrawer}
                                      className="font-bold text-white hover:text-[#F5C518]"
                                    >
                                      {item.movie.title}
                                    </Link>
                                  </>
                                )}
                              </p>
                              {item.commentText && (
                                <p className="mt-0.5 line-clamp-1 text-xs text-zinc-300 italic">
                                  &ldquo;{item.commentText}&rdquo;
                                </p>
                              )}
                              <p className="mt-1 text-xs text-zinc-300">
                                {formatRelativeTime(item.createdAt)}
                              </p>
                            </div>
                          </div>

                          {item.movie && (
                            <Link
                              href={movieHref}
                              onClick={closeNotificationsDrawer}
                              className="shrink-0"
                            >
                              <MoviePoster
                                movieId={item.movie.id}
                                title={item.movie.title}
                                posterPath={item.movie.poster_path}
                                releaseDate={item.movie.release_date}
                                size="w185"
                                compact
                                className="h-14 w-10"
                              />
                            </Link>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* SECTION 3 — FIND FRIENDS / SUGGESTED FOR YOU */}
              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#7C5CFF]" />
                  <h3 className="text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
                    Suggested For You
                  </h3>
                </div>

                <div className="relative mb-3">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-300" />
                  <input
                    type="text"
                    value={friendSearch}
                    onChange={(e) => setFriendSearch(e.target.value)}
                    placeholder="Search users by name or @username..."
                    className="w-full rounded-xl border border-white/10 bg-[#0F1014] py-2.5 pr-9 pl-10 text-sm text-white placeholder-zinc-400 focus:border-[#7C5CFF] focus:outline-none"
                  />
                  {friendSearch && (
                    <button
                      type="button"
                      onClick={() => setFriendSearch("")}
                      aria-label="Clear user search"
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-300 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {filteredPeople.length === 0 ? (
                  <p className="rounded-2xl border border-white/[0.06] bg-[#0F1014]/70 p-4 text-center text-sm text-zinc-300">
                    No Cinesay members matched &ldquo;{friendSearch}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredPeople.map((person) => {
                      const status = getFollowStatus(person.id);
                      const incomingReq = incomingRequests.find(
                        (r) => r.user.id === person.id
                      );
                      return (
                        <div
                          key={person.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#0F1014]/75 p-3.5"
                        >
                          <Link
                            href={getUserHref(person.username, currentUser.username)}
                            onClick={closeNotificationsDrawer}
                            className="group flex min-w-0 flex-1 items-center gap-3"
                          >
                            <UserAvatar
                              src={person.avatarUrl}
                              name={person.displayName}
                              size="md"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-base font-bold text-white group-hover:text-[#F5C518]">
                                  {person.displayName}
                                </span>
                                {typeof person.tasteMatch === "number" && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#7C5CFF]/20 px-2 py-0.5 text-xs font-semibold text-[#C4B5FD]">
                                    <Sparkles className="h-3 w-3 text-[#7C5CFF]" />
                                    {person.tasteMatch}%
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-xs text-zinc-300">
                                @{person.username}
                              </p>
                            </div>
                          </Link>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {incomingReq ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void acceptIncomingRequest(incomingReq.id)
                                  }
                                  className="rounded-full bg-[#F5C518] px-3 py-1.5 text-xs font-bold text-[#0F1014] shadow-sm transition-colors hover:bg-[#ffd234]"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void declineIncomingRequest(incomingReq.id)
                                  }
                                  className="rounded-full border border-white/10 bg-[#181A20] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-rose-400/40 hover:text-rose-300"
                                >
                                  Decline
                                </button>
                              </>
                            ) : (
                              <FollowActionButton
                                status={status}
                                size="sm"
                                onClick={() => toggleFollowFriend(person.id)}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
