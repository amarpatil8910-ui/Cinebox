"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Film, ListPlus, Sparkles, X } from "lucide-react";
import { useCinebox } from "@/context/CineboxContext";

export function QuickActionSheet() {
  const {
    isQuickActionOpen,
    setQuickActionOpen,
    openReviewModal,
    openStoryModal,
    openCreateListModal,
  } = useCinebox();

  return (
    <AnimatePresence>
      {isQuickActionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickActionOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: "100%", opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="relative z-10 w-[95vw] max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#181A20] p-6 pb-8 shadow-2xl"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15 md:hidden" />
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-[#F4F4F6]">
                  Quick Action
                </h2>
                <p className="text-xs text-zinc-400 md:text-sm">
                  Log a screening, share what you’re watching, or curate a list.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickActionOpen(false)}
                className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6]"
                aria-label="Close quick action sheet"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => openReviewModal(null)}
                className="group flex w-full items-center gap-4 rounded-2xl border border-white/[0.06] bg-[#0F1014]/70 p-4 text-left transition-all hover:border-[#F5C518]/40 hover:bg-[#0F1014]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5C518]/15 text-[#F5C518]">
                  <Film className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-white group-hover:text-[#F5C518] md:text-base">
                    Log / Review a Movie
                  </div>
                  <div className="text-xs text-zinc-400 md:text-sm">
                    Half-star rating, structured tags & spoiler guard
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openStoryModal(null)}
                className="group flex w-full items-center gap-4 rounded-2xl border border-white/[0.06] bg-[#0F1014]/70 p-4 text-left transition-all hover:border-[#7C5CFF]/50 hover:bg-[#0F1014]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7C5CFF]/15 text-[#7C5CFF]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-white group-hover:text-[#7C5CFF] md:text-base">
                    Post a &ldquo;Watching Now&rdquo; Story
                  </div>
                  <div className="text-xs text-zinc-400 md:text-sm">
                    24-hour full-screen movie card for friends
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={openCreateListModal}
                className="group flex w-full items-center gap-4 rounded-2xl border border-white/[0.06] bg-[#0F1014]/70 p-4 text-left transition-all hover:border-white/25 hover:bg-[#0F1014]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#F4F4F6]">
                  <ListPlus className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-white md:text-base">
                    Create a Movie List
                  </div>
                  <div className="text-xs text-zinc-400 md:text-sm">
                    Build a ranked or themed collection from TMDB
                  </div>
                </div>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
