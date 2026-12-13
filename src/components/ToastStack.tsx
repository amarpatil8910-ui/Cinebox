"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Sparkles, X } from "lucide-react";
import { useCinebox } from "@/context/CineboxContext";
import { cn } from "@/lib/utils";

export function ToastStack() {
  const { toasts, dismissToast } = useCinebox();

  return (
    <div className="pointer-events-none fixed top-4 right-4 left-4 z-[80] flex flex-col items-center gap-2 md:left-auto md:w-80 md:items-end">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.95 }}
            className={cn(
              "pointer-events-auto cinebox-glass flex w-full items-start gap-3 rounded-2xl px-4 py-3 shadow-2xl",
              toast.variant === "gold" && "border-[#F5C518]/35",
              toast.variant === "violet" && "border-[#7C5CFF]/40"
            )}
          >
            <div
              className={cn(
                "mt-0.5 shrink-0",
                toast.variant === "gold"
                  ? "text-[#F5C518]"
                  : toast.variant === "violet"
                  ? "text-[#7C5CFF]"
                  : "text-emerald-400"
              )}
            >
              {toast.variant === "violet" ? (
                <Sparkles className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-semibold text-white">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 truncate text-xs text-zinc-300">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-zinc-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
