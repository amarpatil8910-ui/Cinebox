"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { UserAvatar } from "@/components/UserAvatar";

interface AvatarLightboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  src?: string | null;
  displayName: string;
  username: string;
}

export function AvatarLightboxModal({
  isOpen,
  onClose,
  src,
  displayName,
  username,
}: AvatarLightboxModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${displayName} profile photo`}
          className="fixed inset-0 z-[70] flex items-center justify-center p-6"
        >
          {/* Click-outside dark blurred backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md"
          />

          {/* Top-right Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close avatar preview"
            className="fixed top-5 right-5 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#181A20]/90 text-white transition-colors hover:border-[#F5C518]/60 hover:text-[#F5C518]"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Centered Portrait + Identity */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative z-10 flex flex-col items-center text-center"
          >
            <UserAvatar
              src={src}
              name={displayName}
              size="xl"
              className="h-64 w-64 text-5xl ring-4 ring-[#F5C518]/60 shadow-[0_24px_80px_rgba(0,0,0,0.85)] sm:h-80 sm:w-80 sm:text-6xl"
            />
            <p className="mt-5 text-2xl font-extrabold tracking-tight text-white">
              {displayName}
            </p>
            <p className="mt-1 text-sm font-medium text-[#7C5CFF]">
              @{username}
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
