"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { UserAvatar } from "@/components/UserAvatar";
import { FollowActionButton } from "@/components/FollowActionButton";
import { UserProfile } from "@/types/cinesay";
import { getUserHref } from "@/lib/utils";

interface FollowListModalProps {
  isOpen: boolean;
  title: string;
  users: UserProfile[];
  onClose: () => void;
}

export function FollowListModal({
  isOpen,
  title,
  users,
  onClose,
}: FollowListModalProps) {
  const { currentUser, toggleFollowFriend, getFollowStatus } = useCinesay();

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="relative z-10 w-[95vw] max-w-lg max-h-[88vh] overflow-hidden rounded-3xl border border-white/10 bg-[#181A20] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
              <h2 className="text-base font-bold text-[#F4F4F6]">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-full bg-white/5 p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-[#F4F4F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-2.5 overflow-y-auto p-4">
              {users.length === 0 ? (
                <p className="py-10 text-center text-sm text-zinc-400">
                  No users to show yet.
                </p>
              ) : (
                users.map((person) => {
                  const isMe = person.id === currentUser.id;
                  const href = getUserHref(person.username, currentUser.username);
                  return (
                    <div
                      key={person.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#0F1014]/70 p-3"
                    >
                      <Link
                        href={href}
                        onClick={onClose}
                        className="flex min-w-0 flex-1 items-center gap-3 group"
                      >
                        <UserAvatar
                          src={person.avatarUrl}
                          name={person.displayName}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-white group-hover:text-[#F5C518] md:text-base">
                              {person.displayName}
                            </span>
                            {typeof person.tasteMatch === "number" && !isMe && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#7C5CFF]/20 px-2 py-0.5 text-xs font-semibold text-[#C4B5FD]">
                                <Sparkles className="h-3 w-3 text-[#7C5CFF]" />
                                {person.tasteMatch}%
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-zinc-300 md:text-sm">
                            @{person.username}
                          </p>
                        </div>
                      </Link>

                      {!isMe && (
                        <FollowActionButton
                          status={getFollowStatus(person.id)}
                          size="sm"
                          onClick={() => toggleFollowFriend(person.id)}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
