"use client";

import React from "react";
import Link from "next/link";
import { Bell, Database, MessageCircle } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { cn } from "@/lib/utils";

export function TopHeader({
  subtitle,
  rightAction,
  hideSyncPill = false,
  hideBranding = false,
  hideRightIcons = false,
}: {
  subtitle?: string;
  rightAction?: React.ReactNode;
  hideSyncPill?: boolean;
  hideBranding?: boolean;
  hideRightIcons?: boolean;
}) {
  const {
    isLiveSupabase,
    supabaseUserEmail,
    setAuthModalOpen,
    unreadNotificationsCount,
    openNotificationsDrawer,
    totalUnreadMessages,
    incomingRequests,
  } = useCinesay();

  const socialBadgeCount = totalUnreadMessages + incomingRequests.length;

  return (
    <header className="mb-2 flex items-center justify-between gap-2 py-2 md:hidden">
      {!hideBranding ? (
        <Link href="/" className="flex items-center gap-2 group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="Cinesay"
            className="h-8 w-8 shrink-0 object-contain transition-transform group-hover:scale-105"
          />
          <div>
            <span className="text-xl font-bold tracking-tight text-zinc-100">
              Cinesay
            </span>
            {subtitle && (
              <p className="text-[11px] font-medium leading-tight text-zinc-400">
                {subtitle}
              </p>
            )}
          </div>
        </Link>
      ) : (
        <div className="flex items-center gap-2" />
      )}

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#181A20] px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:border-white/20 hover:text-[#F4F4F6]",
            hideSyncPill && "hidden"
          )}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isLiveSupabase && supabaseUserEmail
                ? "bg-emerald-400"
                : isLiveSupabase
                ? "bg-[#7C5CFF]"
                : "bg-[#F5C518]"
            }`}
          />
          <Database className="h-3 w-3" />
          <span>
            {isLiveSupabase
              ? supabaseUserEmail
                ? "Live Sync"
                : "Sign In"
              : "Not Configured"}
          </span>
        </button>
        {!hideRightIcons && (
        <button
          type="button"
          onClick={openNotificationsDrawer}
          aria-label="Open notifications and follow requests"
          className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#181A20] text-zinc-300 transition-colors hover:border-[#F5C518]/60 hover:text-[#F5C518]"
        >
          <Bell className="h-4 w-4" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#F5C518] px-1 text-[10px] font-extrabold text-[#0F1014] shadow-[0_0_10px_rgba(245,197,24,0.45)] ring-2 ring-[#0F1014]">
              {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
            </span>
          )}
        </button>
        )}
        {!hideRightIcons && (
        <Link
          href="/social"
          aria-label="Open Social and messages"
          className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#181A20] text-zinc-300 transition-colors hover:border-[#7C5CFF]/60 hover:text-[#C4B5FD]"
        >
          <MessageCircle className="h-4 w-4" />
          {socialBadgeCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#7C5CFF] px-1 text-[10px] font-extrabold text-white shadow-[0_0_10px_rgba(124,92,255,0.5)] ring-2 ring-[#0F1014]">
              {socialBadgeCount > 9 ? "9+" : socialBadgeCount}
            </span>
          )}
        </Link>
        )}
        {rightAction}
      </div>
    </header>
  );
}
