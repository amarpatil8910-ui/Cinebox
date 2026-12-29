"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { UserAvatar } from "@/components/UserAvatar";
import { getUserHref } from "@/lib/utils";

interface Liker {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
}

export function LikedByModal({
  reviewId,
  open,
  onClose,
}: {
  reviewId: string;
  open: boolean;
  onClose: () => void;
}) {
  const { currentUser } = useCinesay();
  const [likers, setLikers] = useState<Liker[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !reviewId) return;
    let cancelled = false;

    async function load() {
      setLikers([]);
      setLoading(true);
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !isSupabaseConfigured()) {
        if (!cancelled) setLoading(false);
        return;
      }
      const { data: likeRows, error } = await supabase
        .from("review_likes")
        .select("user_id")
        .eq("review_id", reviewId);
      if (error) {
        console.error("[review_likes] likers fetch failed:", error.message);
        if (!cancelled) setLoading(false);
        return;
      }
      const ids = (likeRows ?? []).map((r) => r.user_id);
      if (ids.length === 0) {
        if (!cancelled) {
          setLikers([]);
          setLoading(false);
        }
        return;
      }
      const { data: profRows, error: profError } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .in("id", ids);
      if (profError) {
        console.error("[profiles] likers fetch failed:", profError.message);
        if (!cancelled) setLoading(false);
        return;
      }
      if (cancelled) return;
      const list: Liker[] = (profRows ?? []).map((p) => ({
        id: p.id,
        username: p.username,
        displayName: p.display_name || p.username,
        avatarUrl: p.avatar_url || "",
      }));
      setLikers(list);
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [open, reviewId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: "spring", damping: 24, stiffness: 300 }}
            role="dialog"
            aria-label="Liked by"
            className="relative z-10 flex max-h-[80vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#181A20] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
              <h3 className="text-base font-bold text-[#F4F4F6]">
                Liked by ({likers.length})
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close liked by"
                className="rounded-full bg-white/5 p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-2 py-2">
              {loading ? (
                <div className="py-8 text-center text-sm text-zinc-400">
                  Loading...
                </div>
              ) : likers.length === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-400">
                  No likes yet.
                </p>
              ) : (
                <div className="space-y-1">
                  {likers.map((l) => (
                    <Link
                      key={l.id}
                      href={getUserHref(l.username, currentUser.username)}
                      onClick={onClose}
                      className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/5"
                    >
                      <UserAvatar
                        src={l.avatarUrl}
                        name={l.displayName}
                        className="h-9 w-9 rounded-full"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-zinc-100">
                          {l.displayName}
                        </p>
                        <p className="truncate text-xs text-zinc-400">
                          @{l.username}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}