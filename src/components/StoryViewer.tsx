"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, Check, ChevronLeft, ChevronRight, Send, X } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { getBackdropUrl } from "@/lib/tmdb";
import { formatRelativeTime, getMediaHref, getReleaseYear, getUserHref } from "@/lib/utils";
import { MoviePoster } from "@/components/MoviePoster";
import { UserAvatar } from "@/components/UserAvatar";

const STORY_DURATION_MS = 6500;

export function StoryViewer() {
  const {
    stories,
    activeStoryIndex,
    closeStoryViewer,
    openStoryViewer,
    markStoryViewed,
    isInWatchlist,
    toggleWatchlist,
    sendMessage,
    currentUser,
    showToast,
  } = useCinesay();

  const [reply, setReply] = useState("");
  const [paused, setPaused] = useState(false);

  const story =
    activeStoryIndex !== null && stories[activeStoryIndex]
      ? stories[activeStoryIndex]
      : null;

  const userStories = story
    ? stories
        .filter((s) => s.userId === story.userId)
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
        )
    : [];
  const localIndex = userStories.findIndex((s) => s.id === story?.id);

  useEffect(() => {
    if (!story) return;
    markStoryViewed(story.id);
  }, [story, markStoryViewed]);

  useEffect(() => {
    if (!story || paused || activeStoryIndex === null) return;
    const timer = setTimeout(() => {
      if (activeStoryIndex < stories.length - 1) {
        openStoryViewer(stories[activeStoryIndex + 1].id);
      } else {
        closeStoryViewer();
      }
    }, STORY_DURATION_MS);

    return () => clearTimeout(timer);
  }, [story, paused, activeStoryIndex, stories, openStoryViewer, closeStoryViewer]);

  if (!story || activeStoryIndex === null) return null;

  const backdropUrl = getBackdropUrl(story.movie.backdrop_path, "w1280");
  const saved = isInWatchlist(story.movie.id);
  const isOwnStory = story.userId === currentUser.id;

  const handlePrev = () => {
    if (activeStoryIndex > 0) {
      openStoryViewer(stories[activeStoryIndex - 1].id);
    }
  };

  const handleNext = () => {
    if (activeStoryIndex < stories.length - 1) {
      openStoryViewer(stories[activeStoryIndex + 1].id);
    } else {
      closeStoryViewer();
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    await sendMessage(
      story.user.id,
      `Replying to your "${story.status}" story (${story.movie.title}): ${reply.trim()}`,
      { sharedMovie: story.movie }
    );
    setReply("");
    showToast(`Replied to ${story.user.displayName}`, "Sent in Social chat", "violet");
  };

  return (
    <AnimatePresence>
      <motion.div
        key="story-viewer-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/95 p-0 md:p-6"
      >
        <div
          onMouseDown={() => setPaused(true)}
          onMouseUp={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
          className="relative flex h-full w-full max-w-md flex-col justify-between overflow-hidden bg-[#0F1014] md:h-[88vh] md:max-h-[780px] md:rounded-3xl md:border md:border-white/10"
        >
          {/* Ambient movie backdrop */}
          {backdropUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={backdropUrl}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 blur-xl scale-110"
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-[#0F1014]/55 to-[#0F1014]" />

          {/* Left/Right Invisible Tap Zones */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous story"
            className="absolute inset-y-20 left-0 z-10 w-1/3 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next story"
            className="absolute inset-y-20 right-0 z-10 w-1/3 focus:outline-none"
          />

          {/* Top Progress Bars + Author */}
          <div className="relative z-20 space-y-3 p-4 pt-5">
            <div className="flex gap-1.5">
              {userStories.map((s, idx) => {
                const isPast = idx < localIndex;
                const isCurrent = idx === localIndex;
                return (
                  <div
                    key={s.id}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/20"
                  >
                    {isPast ? (
                      <div className="h-full w-full bg-[#F4F4F6]" />
                    ) : isCurrent ? (
                      <motion.div
                        key={story.id}
                        initial={{ width: "0%" }}
                        animate={{ width: paused ? "50%" : "100%" }}
                        transition={{
                          duration: STORY_DURATION_MS / 1000,
                          ease: "linear",
                        }}
                        className="h-full bg-[#7C5CFF]"
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Link
                  href={getUserHref(
                    isOwnStory ? currentUser.username : story.user.username,
                    currentUser.username
                  )}
                  onClick={closeStoryViewer}
                  className="shrink-0"
                >
                  <UserAvatar
                    src={isOwnStory ? currentUser.avatarUrl : story.user.avatarUrl}
                    name={isOwnStory ? currentUser.displayName : story.user.displayName}
                    size="md"
                    className="h-9 w-9 ring-1 ring-[#7C5CFF]"
                  />
                </Link>
                <div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={getUserHref(
                        isOwnStory ? currentUser.username : story.user.username,
                        currentUser.username
                      )}
                      onClick={closeStoryViewer}
                      className="text-sm font-semibold text-white hover:text-[#F5C518] md:text-base"
                    >
                      {isOwnStory ? currentUser.displayName : story.user.displayName}
                    </Link>
                    <span className="rounded-full bg-[#7C5CFF]/25 px-2.5 py-0.5 text-xs font-semibold text-[#C4B5FD] ring-1 ring-[#7C5CFF]/40">
                      {story.status}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300">
                    {formatRelativeTime(story.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {activeStoryIndex > 0 && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="hidden rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20 md:inline-flex"
                    aria-label="Previous"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                )}
                {activeStoryIndex < stories.length - 1 && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="hidden rounded-full bg-white/10 p-1.5 text-white/80 hover:bg-white/20 md:inline-flex"
                    aria-label="Next"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeStoryViewer}
                  className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                  aria-label="Close story viewer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Center Movie Poster Card + Caption */}
          <div className="relative z-20 mx-auto flex w-full max-w-xs flex-col items-center px-6 text-center">
            <Link
              href={getMediaHref(story.movie)}
              onClick={closeStoryViewer}
              className="group relative block w-48 transition-transform hover:scale-[1.02]"
            >
              <MoviePoster
                movieId={story.movie.id}
                title={story.movie.title}
                posterPath={story.movie.poster_path}
                releaseDate={story.movie.release_date}
                className="aspect-[2/3] w-full shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
              />
              <span className="absolute -top-3 -right-3 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-[#181A20]/90 text-xl shadow-lg">
                {story.emoji}
              </span>
            </Link>

            <Link
              href={getMediaHref(story.movie)}
              onClick={closeStoryViewer}
              className="mt-4 text-xl font-bold tracking-tight text-white hover:text-[#F5C518] md:text-2xl"
            >
              {story.movie.title}{" "}
              <span className="font-normal text-zinc-300">
                ({getReleaseYear(story.movie.release_date)})
              </span>
            </Link>

            {story.caption && (
              <p className="mt-2 rounded-2xl border border-white/10 bg-[#181A20]/80 px-4 py-2.5 text-sm leading-relaxed text-zinc-100 backdrop-blur-md md:text-[15px]">
                &ldquo;{story.caption}&rdquo;
              </p>
            )}

            <button
              type="button"
              onClick={() => toggleWatchlist(story.movie)}
              className={`mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all md:text-sm ${
                saved
                  ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                  : "bg-[#F5C518] text-[#0F1014] shadow-[0_6px_20px_rgba(245,197,24,0.35)] hover:bg-[#ffd234]"
              }`}
            >
              {saved ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  In My Watchlist
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" />
                  Add to My Watchlist
                </>
              )}
            </button>
          </div>

          {/* Bottom Reply in Chat Input */}
          <div className="relative z-20 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {isOwnStory ? (
              <div className="rounded-full border border-white/10 bg-[#181A20]/80 py-2.5 text-center text-xs text-zinc-300 md:text-sm">
                Your 24-hour Watching Now story is live
              </div>
            ) : (
              <form
                onSubmit={handleSendReply}
                className="flex items-center gap-2 rounded-full border border-white/15 bg-[#181A20]/90 px-3 py-1.5 backdrop-blur-md"
              >
                <input
                  type="text"
                  value={reply}
                  onFocus={() => setPaused(true)}
                  onBlur={() => setPaused(false)}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={`Reply to ${story.user.displayName.split(" ")[0]} in chat...`}
                  className="flex-1 bg-transparent px-2 py-1.5 text-sm text-[#F4F4F6] placeholder-zinc-400 focus:outline-none md:text-[15px]"
                />
                <button
                  type="submit"
                  disabled={!reply.trim()}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7C5CFF] text-white disabled:opacity-40"
                  aria-label="Reply in chat"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
