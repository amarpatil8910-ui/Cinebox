"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Lock, Send, Sparkles, X } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { MoviePoster } from "@/components/MoviePoster";
import { UserAvatar } from "@/components/UserAvatar";
import { FollowActionButton } from "@/components/FollowActionButton";
import { getReleaseYear } from "@/lib/utils";
import { SharedMoviePayload } from "@/types/cinesay";

export function ShareToChatModal() {
  const {
    currentUser,
    shareModalMovie,
    shareModalReview,
    closeShareModal,
    friends,
    sendMessage,
    canMessageUser,
    getFollowStatus,
    toggleFollowFriend,
  } = useCinesay();
  const [note, setNote] = useState("");

  if (!shareModalMovie) return null;

  const sortedFriends = [...friends].sort(
    (a, b) => Number(canMessageUser(b.id)) - Number(canMessageUser(a.id))
  );

  const handleSendToFriend = async (friendId: string) => {
    if (!canMessageUser(friendId)) return;
    const sharedPayload: SharedMoviePayload = shareModalReview
      ? {
          id: shareModalMovie.id,
          media_type: shareModalMovie.media_type,
          title: shareModalMovie.title,
          poster_path: shareModalMovie.poster_path,
          backdrop_path: shareModalMovie.backdrop_path,
          release_date: shareModalMovie.release_date,
          vote_average: shareModalMovie.vote_average,
          reviewId: shareModalReview.id,
          movieId: shareModalMovie.id,
          authorUsername: currentUser.username,
          movieTitle: shareModalMovie.title,
          poster: shareModalMovie.poster_path,
          rating: shareModalReview.rating,
          snippet: shareModalReview.reviewText.trim().slice(0, 160),
        }
      : shareModalMovie;
    await sendMessage(
      friendId,
      note.trim() ||
        (shareModalReview
          ? `Check out my review of ${shareModalMovie.title}!`
          : `Check out ${shareModalMovie.title}!`),
      { sharedMovie: sharedPayload }
    );
    setNote("");
    closeShareModal();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeShareModal}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          className="relative z-10 w-[95vw] max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#181A20] p-6 shadow-2xl"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-[#F4F4F6]">
              Share to Chat
            </h2>
            <button
              type="button"
              onClick={closeShareModal}
              className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6]"
              aria-label="Close share modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Movie Preview */}
          <div className="mb-4 flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-[#0F1014] p-3">
            <MoviePoster
              movieId={shareModalMovie.id}
              title={shareModalMovie.title}
              posterPath={shareModalMovie.poster_path}
              releaseDate={shareModalMovie.release_date}
              size="w185"
              compact
              className="h-16 w-11 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white md:text-base">
                {shareModalMovie.title}
              </p>
              <p className="text-xs text-zinc-400 md:text-sm">
                {getReleaseYear(shareModalMovie.release_date)} • Rich Movie Card
              </p>
              {shareModalReview && (
                <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-zinc-300">
                  <span className="font-semibold text-[#F5C518]">
                    ★ {shareModalReview.rating}{" "}
                  </span>
                  {shareModalReview.reviewText}
                </p>
              )}
            </div>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add a message (optional)..."
            className="mb-4 w-full rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2.5 text-base text-white placeholder-zinc-400 focus:border-[#7C5CFF] focus:outline-none"
          />

          <p className="mb-2.5 text-xs font-semibold tracking-wider text-zinc-300 uppercase md:text-sm">
            Send directly to accepted friends
          </p>
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {sortedFriends.map((friend) => {
              const status = getFollowStatus(friend.id);
              const unlocked = canMessageUser(friend.id);
              return (
                <div
                  key={friend.id}
                  onClick={unlocked ? () => handleSendToFriend(friend.id) : undefined}
                  role={unlocked ? "button" : undefined}
                  tabIndex={unlocked ? 0 : undefined}
                  onKeyDown={
                    unlocked
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            void handleSendToFriend(friend.id);
                          }
                        }
                      : undefined
                  }
                  className={
                    unlocked
                      ? "flex w-full cursor-pointer items-center justify-between rounded-2xl border border-white/[0.06] bg-[#0F1014]/70 p-2.5 text-left transition-colors hover:border-[#7C5CFF]/50 hover:bg-[#0F1014]"
                      : "flex w-full items-center justify-between rounded-2xl border border-white/[0.04] bg-[#0F1014]/40 p-2.5 text-left opacity-80"
                  }
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar
                      src={friend.avatarUrl}
                      name={friend.displayName}
                      size="md"
                      className="h-9 w-9 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {friend.displayName}
                      </p>
                      {unlocked ? (
                        <p className="inline-flex items-center gap-1 text-xs text-[#C4B5FD]">
                          <Sparkles className="h-3 w-3 text-[#7C5CFF]" />
                          {typeof friend.tasteMatch === "number"
                            ? `${friend.tasteMatch}% Taste Match`
                            : "Direct messages unlocked"}
                        </p>
                      ) : (
                        <p className="inline-flex items-center gap-1 text-xs text-zinc-300">
                          <Lock className="h-3 w-3 text-zinc-300" />
                          {status === "requested"
                            ? "Request pending approval"
                            : "Follow to unlock DMs"}
                        </p>
                      )}
                    </div>
                  </div>
                  {unlocked ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7C5CFF]/20 text-[#C4B5FD]">
                      <Send className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <FollowActionButton
                      status={status}
                      size="sm"
                      onClick={() => toggleFollowFriend(friend.id)}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
