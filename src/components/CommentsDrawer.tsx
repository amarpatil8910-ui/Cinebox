"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Send, X } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { UserAvatar } from "@/components/UserAvatar";
import { getUserHref } from "@/lib/utils";
import type { CommentItem } from "@/types/cinesay";

export function CommentsDrawer() {
  const {
    currentUser,
    addComment,
    fetchComments,
    closeCommentsDrawer,
    commentDrawerReviewId,
  } = useCinesay();

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [reply, setReply] = useState("");
  const [loadedReviewId, setLoadedReviewId] = useState<string | null>(null);

  useEffect(() => {
    if (!commentDrawerReviewId) return;
    if (commentDrawerReviewId === loadedReviewId) return;
    let cancelled = false;
    fetchComments(commentDrawerReviewId).then((result) => {
      if (!cancelled) {
        setComments(result);
        setLoadedReviewId(commentDrawerReviewId);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [commentDrawerReviewId, fetchComments, loadedReviewId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim() || !commentDrawerReviewId) return;
    await addComment(commentDrawerReviewId, reply);
    setReply("");
    if (commentDrawerReviewId) {
      const updated = await fetchComments(commentDrawerReviewId);
      setComments(updated);
    }
  };

  return (
    <AnimatePresence>
      {commentDrawerReviewId && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCommentsDrawer}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Comments"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="relative flex h-[70vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-[#181A20] border border-white/10 md:rounded-2xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeCommentsDrawer}
                  className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                  aria-label="Close comments"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <h2 className="text-sm font-bold text-zinc-100">Comments</h2>
              </div>
              <button
                type="button"
                onClick={closeCommentsDrawer}
                className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                aria-label="Close comments"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Review summary */}
            {commentDrawerReviewId && (() => {
              // Find the review from context's reviews array via a lightweight
              // lookup — but we don't have it here, so we just show a generic
              // header. The comments themselves carry the reviewId.
              return null;
            })()}

            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
              {!commentDrawerReviewId || loadedReviewId !== commentDrawerReviewId ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#F5C518] border-t-transparent" />
                </div>
              ) : comments.length === 0 ? (
                <div className="py-8 text-center text-sm text-zinc-400">
                  No comments yet. Be the first!
                </div>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="flex gap-2.5">
                    <UserAvatar
                      src={comment.userAvatar}
                      name={comment.userName}
                      size="xs"
                      className="w-8 h-8 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <Link
                          href={getUserHref(comment.userUsername, currentUser.username)}
                          className="text-sm font-semibold text-zinc-100 hover:text-[#F5C518]"
                        >
                          {comment.userName}
                        </Link>
                        <span className="text-xs text-zinc-500">
                          {new Date(comment.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm leading-relaxed text-zinc-200 break-words">
                        {comment.text}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Comment input */}
            <form
              onSubmit={handleSubmit}
              className="flex shrink-0 items-center gap-2 border-t border-white/10 px-3 py-2.5"
            >
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 rounded-full border border-white/10 bg-[#0F1014] px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#7C5CFF]/50"
              />
              <button
                type="submit"
                disabled={!reply.trim()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5C518] text-[#0F1014] disabled:opacity-40"
                aria-label="Post comment"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}