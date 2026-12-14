"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  ArrowLeft,
  Bell,
  Bookmark,
  Check,
  Eye,
  EyeOff,
  Film,
  Lock,
  Search,
  Send,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { TopHeader } from "@/components/TopHeader";
import { MoviePoster } from "@/components/MoviePoster";
import { MovieSearchPicker } from "@/components/MovieSearchPicker";
import { UserAvatar } from "@/components/UserAvatar";
import { FollowActionButton } from "@/components/FollowActionButton";
import { ChatMessage, Conversation, MovieSummary, UserProfile } from "@/types/cinesay";
import { cn, formatRelativeTime, getMediaHref, getReleaseYear, getUserHref } from "@/lib/utils";

function findOrCreateConversation(
  friendId: string | null,
  conversations: Conversation[],
  friends: UserProfile[]
): Conversation | null {
  if (!friendId) return null;
  const existing = conversations.find((c) => c.friend.id === friendId);
  if (existing) return existing;
  const friend = friends.find((f) => f.id === friendId);
  if (!friend) return null;
  return {
    id: `conv-${friend.id}`,
    friend,
    messages: [],
    unreadCount: 0,
    lastActivityAt: new Date().toISOString(),
  };
}

function SocialPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const friendUsernameParam = searchParams.get("friend");

  const {
    currentUser,
    settings,
    friends,
    followers,
    incomingRequests,
    unreadNotificationsCount,
    openNotificationsDrawer,
    acceptIncomingRequest,
    declineIncomingRequest,
    searchUsers,
    conversations,
    sendMessage,
    markConversationRead,
    isInWatchlist,
    toggleWatchlist,
    toggleFollowFriend,
    getFollowStatus,
    canMessageUser,
    showToast,
  } = useCinesay();

  const initialDeepLinkedFriendId = useMemo(() => {
    if (!friendUsernameParam) return null;
    const found = friends.find(
      (f) => f.username.toLowerCase() === friendUsernameParam.toLowerCase()
    );
    return found?.id ?? null;
  }, [friendUsernameParam, friends]);

  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [clearedDeepLink, setClearedDeepLink] = useState(false);
  const activeFriendId =
    selectedFriendId ?? (clearedDeepLink ? null : initialDeepLinkedFriendId);
  const [searchQuery, setSearchQuery] = useState("");
  const [peopleQuery, setPeopleQuery] = useState("");
  const [peopleResults, setPeopleResults] = useState<UserProfile[] | null>(null);
  const [messageText, setMessageText] = useState("");
  const [spoilerMask, setSpoilerMask] = useState(false);
  const [moviePickerOpen, setMoviePickerOpen] = useState(false);
  const [sharedBoxOpen, setSharedBoxOpen] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // On mobile (< 768px), null activeFriendId shows the list.
  // On desktop (>= 768px), if nothing is explicitly selected yet, preview the first conversation in the right pane.
  const desktopSelectedFriendId =
    activeFriendId ?? conversations[0]?.friend.id ?? friends[0]?.id ?? null;

  const mobileActiveConversation = useMemo(
    () => findOrCreateConversation(activeFriendId, conversations, friends),
    [activeFriendId, conversations, friends]
  );

  const desktopActiveConversation = useMemo(
    () =>
      findOrCreateConversation(desktopSelectedFriendId, conversations, friends),
    [desktopSelectedFriendId, conversations, friends]
  );

  const openChat = (friendId: string) => {
    const hasExistingConv = conversations.some((c) => c.friend.id === friendId);
    if (!canMessageUser(friendId) && !hasExistingConv) {
      showToast(
        "Follow request required",
        "Follow request must be accepted before messaging"
      );
      return;
    }
    setSelectedFriendId(friendId);
    setClearedDeepLink(false);
    setSharedBoxOpen(false);
    setMoviePickerOpen(false);
    markConversationRead(friendId);
  };

  const handleSendText = async (
    e: React.FormEvent,
    targetFriendId: string | undefined
  ) => {
    e.preventDefault();
    if (!targetFriendId || !messageText.trim()) return;
    await sendMessage(targetFriendId, messageText, {
      isSpoiler: spoilerMask,
    });
    setMessageText("");
    setSpoilerMask(false);
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const handleSendMovieCard = async (
    movie: MovieSummary,
    targetFriendId: string | undefined
  ) => {
    if (!targetFriendId) return;
    await sendMessage(
      targetFriendId,
      messageText.trim() || `Sent a recommendation`,
      { isSpoiler: spoilerMask, sharedMovie: movie }
    );
    setMessageText("");
    setMoviePickerOpen(false);
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.friend.displayName.toLowerCase().includes(q) ||
        c.friend.username.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  // Live people search (debounced 300ms) against public.profiles
  useEffect(() => {
    const q = peopleQuery.trim();
    if (!q) {
      queueMicrotask(() => setPeopleResults(null));
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const results = await searchUsers(q);
      if (!cancelled) setPeopleResults(results);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [peopleQuery, searchUsers]);

  // Suggested users shown when the people search is empty
  const suggestedPeople = useMemo(() => {
    const byId = new Map<string, UserProfile>();
    for (const f of friends) {
      if (f.id !== currentUser.id) byId.set(f.id, f);
    }
    for (const f of followers) {
      if (f.id !== currentUser.id && !byId.has(f.id)) byId.set(f.id, f);
    }
    return Array.from(byId.values()).slice(0, 6);
  }, [friends, followers, currentUser.id]);

  const peopleToShow = peopleResults ?? suggestedPeople;

  // Helper to render the Conversations list pane
  const renderConversationListPane = (selectedId: string | null) => (
    <div className="flex h-full flex-col">
      {/* Search Conversations + Notifications bell */}
      <div className="mb-2.5 flex shrink-0 items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full rounded-xl border border-white/[0.07] bg-[#181A20] py-2 pr-9 pl-10 text-sm text-zinc-100 placeholder-zinc-400 focus:border-[#7C5CFF] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={openNotificationsDrawer}
          aria-label="Open notifications and follow requests"
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.07] bg-[#181A20] text-zinc-300 transition-colors hover:border-[#F5C518]/60 hover:text-[#F5C518]"
        >
          <Bell className="h-5 w-5" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F5C518] px-1 text-[11px] font-extrabold text-[#0F1014] shadow-[0_0_10px_rgba(245,197,24,0.45)] ring-2 ring-[#0F1014]">
              {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto pr-0.5">
        {/* Find Friends: live profiles search with relationship actions */}
        <section>
          <h2 className="mb-2 px-1 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            Find Friends
          </h2>
          <div className="relative mb-2.5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={peopleQuery}
              onChange={(e) => setPeopleQuery(e.target.value)}
              placeholder="Search people by name or @username..."
              aria-label="Search people"
              className="w-full rounded-xl border border-white/[0.07] bg-[#181A20] py-2 pr-9 pl-10 text-sm text-zinc-100 placeholder-zinc-400 focus:border-[#7C5CFF] focus:outline-none"
            />
            {peopleQuery && (
              <button
                type="button"
                onClick={() => setPeopleQuery("")}
                aria-label="Clear people search"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="space-y-2">
            {peopleToShow.length === 0 ? (
              <div className="cinesay-card p-3.5 text-center text-sm text-zinc-400">
                {peopleQuery.trim()
                  ? `No people matched "${peopleQuery.trim()}".`
                  : "No suggested people yet."}
              </div>
            ) : (
              peopleToShow.map((person) => {
                const incomingReq = incomingRequests.find(
                  (r) => r.user.id === person.id
                );
                return (
                  <div
                    key={person.id}
                    className="cinesay-card flex items-center justify-between gap-3 rounded-xl px-3 py-2.5"
                  >
                    <Link
                      href={getUserHref(person.username, currentUser.username)}
                      className="group flex min-w-0 flex-1 items-center gap-2.5"
                    >
                      <UserAvatar
                        src={person.avatarUrl}
                        name={person.displayName}
                        size="md"
                      />
                      <div className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-zinc-100 group-hover:text-[#F5C518]">
                          {person.displayName}
                        </span>
                        <span className="block truncate text-xs text-zinc-400">
                          @{person.username}
                        </span>
                      </div>
                    </Link>
                    {incomingReq ? (
                      <div className="flex shrink-0 items-center gap-1.5">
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
                      </div>
                    ) : (
                      <FollowActionButton
                        status={getFollowStatus(person.id)}
                        size="sm"
                        onClick={() => void toggleFollowFriend(person.id)}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Active Chats */}
        <section>
          <h2 className="mb-2 px-1 text-xs font-semibold tracking-wider text-zinc-400 uppercase">
            Messages
          </h2>
          <div className="space-y-2">
            {filteredConversations.length === 0 ? (
              <div className="cinesay-card p-3.5 text-center text-sm text-zinc-400">
                No matching friend conversations found.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const lastMsg = conv.messages[conv.messages.length - 1];
                const sharedCount = conv.messages.filter((m) => m.sharedMovie).length;
                const isSelected = selectedId === conv.friend.id;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => openChat(conv.friend.id)}
                    className={cn(
                      "cinesay-card flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors",
                      isSelected
                        ? "md:border-[#7C5CFF]/70 md:bg-[#7C5CFF]/10"
                        : "hover:border-[#7C5CFF]/40"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="relative shrink-0">
                        <UserAvatar
                          src={conv.friend.avatarUrl}
                          name={conv.friend.displayName}
                          size="md"
                        />
                        {conv.unreadCount > 0 && (
                          <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-[#7C5CFF] ring-2 ring-[#181A20]" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-zinc-100">
                            {conv.friend.displayName}
                          </span>
                          {typeof conv.friend.tasteMatch === "number" && (
                            <span className="rounded-full bg-[#7C5CFF]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#C4B5FD]">
                              {conv.friend.tasteMatch}% Match
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-zinc-400">
                          {lastMsg
                            ? lastMsg.isSpoiler
                              ? "🔒 Spoiler-masked message"
                              : lastMsg.sharedMovie
                              ? `🎬 ${lastMsg.sharedMovie.title} — ${lastMsg.content}`
                              : lastMsg.content
                            : "Tap to start chatting"}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs text-zinc-400">
                        {formatRelativeTime(conv.lastActivityAt)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {sharedCount > 0 && (
                          <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-zinc-400">
                            {sharedCount}
                          </span>
                        )}
                        {conv.unreadCount > 0 && (
                          <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#7C5CFF] px-1.5 text-xs font-bold text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );

  // Helper to render Active Chat Thread
  const renderChatPane = (
    conv: Conversation,
    showMobileBack: boolean
  ) => {
    const friend = conv.friend;
    const friendFollowStatus = getFollowStatus(friend.id);
    const dmUnlocked = friendFollowStatus === "following";
    const seenIds = new Set<number>();
    const sharedMovies: NonNullable<ChatMessage["sharedMovie"]>[] = [];
    for (const msg of conv.messages) {
      if (msg.sharedMovie && !seenIds.has(msg.sharedMovie.id)) {
        seenIds.add(msg.sharedMovie.id);
        sharedMovies.push(msg.sharedMovie);
      }
    }

    return (
      <div className="flex h-full flex-col">
        {/* Chat Header */}
        <div className="cinesay-card mb-3 flex shrink-0 items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            {showMobileBack && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFriendId(null);
                  setClearedDeepLink(true);
                }}
                className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6] md:hidden"
                aria-label="Back to messages"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <Link
              href={getUserHref(friend.username, currentUser.username)}
              className="group flex min-w-0 items-center gap-3"
            >
              <UserAvatar src={friend.avatarUrl} name={friend.displayName} size="md" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-sm font-bold text-zinc-100 group-hover:text-[#F5C518] md:text-base">
                    {friend.displayName}
                  </h2>
                  {typeof friend.tasteMatch === "number" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#7C5CFF]/20 px-2 py-0.5 text-xs font-semibold text-[#C4B5FD]">
                      {friend.tasteMatch}% Match
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400">@{friend.username}</p>
              </div>
            </Link>
          </div>

          {/* Shared Box Button */}
          <button
            type="button"
            onClick={() => setSharedBoxOpen((p) => !p)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all md:text-sm",
              sharedBoxOpen
                ? "border-[#F5C518] bg-[#F5C518] text-[#0F1014]"
                : "border-white/10 bg-[#0F1014] text-[#F4F4F6] hover:border-[#7C5CFF]/50"
            )}
          >
            <Archive className="h-3.5 w-3.5" />
            <span>Shared Box</span>
            <span className="rounded-full bg-black/20 px-1.5 text-xs">
              {sharedMovies.length}
            </span>
          </button>
        </div>

        {/* Shared Box Drawer */}
        <AnimatePresence>
          {sharedBoxOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mb-3 shrink-0 overflow-hidden"
            >
              <div className="cinesay-card p-3.5 md:p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold tracking-wider text-[#F5C518] uppercase">
                      Shared Box • {sharedMovies.length} Titles
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Every movie &amp; series shared between you and{" "}
                      {friend.displayName.split(" ")[0]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSharedBoxOpen(false)}
                    className="rounded-full p-1 text-zinc-400 hover:bg-white/5"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {sharedMovies.length === 0 ? (
                  <p className="py-4 text-center text-sm text-zinc-400">
                    No titles shared in this chat yet. Tap the film icon below to send one!
                  </p>
                ) : (
                  <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                    {sharedMovies.map((m) => {
                      const saved = isInWatchlist(m.id);
                      return (
                        <div
                          key={m.id}
                          className="w-32 shrink-0 rounded-xl border border-white/[0.06] bg-[#0F1014] p-2.5"
                        >
                          <Link href={getMediaHref(m)}>
                            <MoviePoster
                              movieId={m.id}
                              title={m.title}
                              posterPath={m.poster_path}
                              releaseDate={m.release_date}
                              size="w185"
                              compact
                              className="aspect-[2/3] w-full"
                            />
                            <p className="mt-1.5 truncate text-xs font-semibold text-white">
                              {m.title}
                            </p>
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              toggleWatchlist({
                                ...m,
                                overview: "",
                              })
                            }
                            className={`mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg py-1 text-xs font-semibold ${
                              saved
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-white/5 text-zinc-400 hover:text-[#F5C518]"
                            }`}
                          >
                            {saved ? (
                              <>
                                <Check className="h-3 w-3" /> Saved
                              </>
                            ) : (
                              <>
                                <Bookmark className="h-3 w-3" /> Watchlist
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Messages Thread */}
        <div className="cinesay-card flex-1 space-y-2.5 overflow-y-auto p-3.5">
          {conv.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Sparkles className="mb-2 h-7 w-7 text-[#7C5CFF]" />
              <p className="text-base font-bold text-white md:text-lg">
                Start chatting with {friend.displayName}
              </p>
              <p className="mt-1 max-w-xs text-sm leading-relaxed text-zinc-400">
                Share movie cards, debate endings with Spoiler Mask, and build your Shared Box.
              </p>
            </div>
          ) : (
            conv.messages.map((msg) => {
              const isMe = msg.senderId === currentUser.id;
              const isRevealed =
                revealedSpoilers[msg.id] || !settings.defaultSpoilerProtection;
              const movie = msg.sharedMovie;
              const movieSaved = movie ? isInWatchlist(movie.id) : false;
              const reviewHref =
                movie?.reviewId && movie.authorUsername
                  ? movie.authorUsername.toLowerCase() ===
                      currentUser.username.toLowerCase()
                    ? `/profile?tab=reviews&reviewId=${movie.reviewId}`
                    : `/user/${movie.authorUsername}?tab=reviews&reviewId=${movie.reviewId}`
                  : null;

              return (
                <div
                  key={msg.id}
                  className={cn("flex flex-col", isMe ? "items-end" : "items-start")}
                >
                  <div
                    className={cn(
                      "max-w-[85%] space-y-1.5 rounded-2xl px-3 py-2 sm:max-w-[72%]",
                      isMe
                        ? "bg-[#7C5CFF] text-white"
                        : "border border-white/[0.08] bg-[#0F1014] text-[#F4F4F6]"
                    )}
                  >
                    {/* Rich Movie Card inside Chat */}
                    {movie && (
                      <div
                        onClick={
                          reviewHref ? () => router.push(reviewHref) : undefined
                        }
                        className={cn(
                          "overflow-hidden rounded-xl border border-white/10 bg-[#181A20] p-2.5 text-[#F4F4F6]",
                          reviewHref &&
                            "cursor-pointer hover:border-[#F5C518]/50 transition-colors"
                        )}
                      >
                        <div className="flex gap-3">
                          <Link
                            href={getMediaHref(movie)}
                            onClick={(e) => e.stopPropagation()}
                            className="shrink-0"
                          >
                            <MoviePoster
                              movieId={movie.id}
                              title={movie.title}
                              posterPath={movie.poster_path}
                              releaseDate={movie.release_date}
                              size="w185"
                              compact
                              className="h-20 w-14"
                            />
                          </Link>
                          <div className="flex min-w-0 flex-1 flex-col justify-between">
                            <div>
                              <Link
                                href={getMediaHref(movie)}
                                onClick={(e) => e.stopPropagation()}
                                className="line-clamp-1 text-base font-bold leading-snug text-white hover:text-[#F5C518] md:text-lg"
                              >
                                {movie.title}
                              </Link>
                              <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-300 md:text-sm">
                                <span>{getReleaseYear(movie.release_date)}</span>
                                {movie.vote_average > 0 && (
                                  <span className="inline-flex items-center gap-0.5 text-[#F5C518]">
                                    <Star className="h-3 w-3 fill-[#F5C518]" />
                                    {(movie.vote_average / 2).toFixed(1)}
                                  </span>
                                )}
                              </div>
                              {movie.reviewId &&
                                (movie.snippet || movie.rating) && (
                                  <p className="mt-1 line-clamp-2 text-xs leading-snug text-zinc-300">
                                    {movie.rating ? (
                                      <span className="font-semibold text-[#F5C518]">
                                        ★ {movie.rating}{" "}
                                      </span>
                                    ) : null}
                                    {movie.snippet}
                                  </p>
                                )}
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleWatchlist({ ...movie, overview: "" });
                              }}
                              className={`mt-2 inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                                movieSaved
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-[#F5C518] text-[#0F1014]"
                              }`}
                            >
                              {movieSaved ? (
                                <>
                                  <Check className="h-3 w-3" /> In Watchlist
                                </>
                              ) : (
                                <>
                                  <Bookmark className="h-3 w-3" /> + Watchlist
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Message Text with Spoiler Mask */}
                    {msg.content && (
                      <div className="relative">
                        <p
                          onClick={() => {
                            if (msg.isSpoiler && !isRevealed) {
                              setRevealedSpoilers((prev) => ({
                                ...prev,
                                [msg.id]: true,
                              }));
                            }
                          }}
                          className={cn(
                            "text-sm leading-snug transition-all duration-300",
                            isMe ? "text-zinc-100" : "text-zinc-200",
                            msg.isSpoiler &&
                              !isRevealed &&
                              "cursor-pointer blur-sm select-none"
                          )}
                        >
                          {msg.content}
                        </p>
                        {msg.isSpoiler && !isRevealed && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedSpoilers((prev) => ({
                                ...prev,
                                [msg.id]: true,
                              }))
                            }
                            className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-0.5 text-xs font-semibold text-[#C4B5FD] backdrop-blur-sm"
                          >
                            <Eye className="h-3 w-3" />
                            Spoiler Masked • Tap to reveal
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <span className="mt-1 px-1 text-xs text-zinc-300">
                    {formatRelativeTime(msg.createdAt)}
                  </span>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Movie Picker Popover inside Chat */}
        <AnimatePresence>
          {dmUnlocked && moviePickerOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="cinesay-card mt-2 shrink-0 p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#F4F4F6]">
                  Send a Movie or Series Card
                </span>
                <button
                  type="button"
                  onClick={() => setMoviePickerOpen(false)}
                  className="text-[#9CA3AF] hover:text-[#F4F4F6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <MovieSearchPicker
                onSelect={(m) => handleSendMovieCard(m, friend.id)}
                autoFocus
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Chat Composer or DM Lock Banner */}
        {dmUnlocked ? (
          <form
            onSubmit={(e) => handleSendText(e, friend.id)}
            className="cinesay-card mt-2 flex shrink-0 items-center gap-2 p-2"
          >
            <button
              type="button"
              onClick={() => setMoviePickerOpen((p) => !p)}
              title="Attach movie or series card"
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                moviePickerOpen
                  ? "bg-[#F5C518] text-[#0F1014]"
                  : "bg-white/5 text-[#9CA3AF] hover:text-[#F4F4F6]"
              )}
            >
              <Film className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSpoilerMask((p) => !p)}
              title="Toggle Spoiler Mask"
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold transition-colors",
                spoilerMask
                  ? "bg-[#7C5CFF]/25 text-[#C4B5FD] ring-1 ring-[#7C5CFF]/50"
                  : "bg-white/5 text-zinc-400 hover:text-[#F4F4F6]"
              )}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Spoiler Mask</span>
            </button>

            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={
                spoilerMask
                  ? "Type a spoiler-masked message..."
                  : `Message ${friend.displayName.split(" ")[0]}...`
              }
              className="flex-1 bg-transparent px-2 py-1.5 text-sm text-zinc-100 placeholder-zinc-400 focus:outline-none"
            />

            <button
              type="submit"
              disabled={!messageText.trim()}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5C518] text-[#0F1014] disabled:opacity-40"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="cinesay-card mt-2 flex shrink-0 flex-wrap items-center justify-between gap-3 border-white/10 p-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/5 text-zinc-300">
                <Lock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold text-white">
                  Direct messaging locked
                </p>
                <p className="text-xs text-zinc-300 md:text-sm">
                  Follow request must be accepted before messaging {friend.displayName}.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <FollowActionButton
                status={friendFollowStatus}
                size="sm"
                onClick={() => toggleFollowFriend(friend.id)}
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <TopHeader subtitle="Real-Time Chat & Shared Watchlists" />

      {/* Desktop Page Title */}
      <div className="mb-3 hidden items-center justify-between py-2 md:flex">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h1 className="text-xl font-bold tracking-tight text-zinc-100">
            Social &amp; Messages
          </h1>
          <p className="text-xs text-zinc-400">
            Real-time film conversations, direct messages, and shared watchlists
          </p>
        </div>
      </div>

      {/* MOBILE STACKED FLOW (< 768px) */}
      <div className="md:hidden">
        {mobileActiveConversation ? (
          <div className="h-[calc(100vh-11rem)]">
            {renderChatPane(mobileActiveConversation, true)}
          </div>
        ) : (
          renderConversationListPane(null)
        )}
      </div>

      {/* DESKTOP SPLIT-PANE FLOW (>= 768px) */}
      <div className="hidden md:grid md:h-[calc(100vh-6.25rem)] md:grid-cols-12 md:gap-4">
        <div className="md:col-span-5 lg:col-span-4 min-h-0">
          {renderConversationListPane(desktopSelectedFriendId)}
        </div>
        <div className="md:col-span-7 lg:col-span-8 min-h-0">
          {desktopActiveConversation ? (
            renderChatPane(desktopActiveConversation, false)
          ) : (
            <div className="cinesay-card flex h-full flex-col items-center justify-center p-6 text-center">
              <Sparkles className="mb-3 h-7 w-7 text-[#7C5CFF]" />
              <p className="text-base font-bold text-zinc-100">
                Select a conversation
              </p>
              <p className="mt-1 max-w-xs text-sm leading-relaxed text-zinc-400">
                Pick a friend from the left panel to share movie cards and chat in real time.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SocialPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4 pt-2">
          <div className="h-12 animate-pulse rounded-2xl bg-[#181A20]" />
          <div className="h-64 animate-pulse rounded-2xl bg-[#181A20]" />
        </div>
      }
    >
      <SocialPageContent />
    </Suspense>
  );
}
