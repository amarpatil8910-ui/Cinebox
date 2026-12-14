"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Compass,
  Database,
  Home,
  MessageCircle,
  Plus,
  Settings,
  User,
} from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { UserAvatar } from "@/components/UserAvatar";
import { cn } from "@/lib/utils";

export function DesktopSidebar() {
  const pathname = usePathname();
  const {
    currentUser,
    setQuickActionOpen,
    totalUnreadMessages,
    unreadNotificationsCount,
    openNotificationsDrawer,
    isLiveSupabase,
    supabaseUserEmail,
    setAuthModalOpen,
  } = useCinesay();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/explore", label: "Explore", icon: Compass },
    {
      href: "/social",
      label: "Social",
      icon: MessageCircle,
      badge: totalUnreadMessages,
    },
    { href: "/profile", label: "Profile", icon: User },
  ];

  return (
    <aside
      aria-label="Desktop navigation"
      className="fixed inset-y-0 left-0 z-40 hidden w-56 flex-col justify-between border-r border-white/[0.07] bg-[#181A20] px-3.5 pt-5 pb-16 md:flex"
    >
      <div className="space-y-5">
        {/* Brand Header */}
        <Link href="/" className="flex items-center gap-2.5 px-1.5 group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/app-icon.png"
            alt="Cinesay"
            className="h-9 w-9 shrink-0 object-contain transition-transform group-hover:scale-105"
          />
          <div>
            <span className="block text-lg font-bold tracking-tight text-zinc-100">
              Cinesay
            </span>
            <span className="block text-xs font-medium text-zinc-400">
              Social Film Diary
            </span>
          </div>
        </Link>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={() => setQuickActionOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5C518] px-3 py-2 text-sm font-bold text-[#0F1014] shadow-[0_6px_20px_rgba(245,197,24,0.24)] transition-all hover:bg-[#ffd234] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.75} />
          Log / Post Story
        </button>

        {/* 4 Core Nav Tabs */}
        <nav className="space-y-1">
          {navItems.map(({ href, label, icon: Icon, badge }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#F5C518]/12 text-[#F5C518] ring-1 ring-[#F5C518]/25"
                    : "text-zinc-300 hover:bg-white/[0.04] hover:text-zinc-100"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" strokeWidth={2} />
                  {label}
                </span>
                {typeof badge === "number" && badge > 0 && (
                  <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#7C5CFF] px-1.5 text-xs font-bold text-white shadow-[0_0_10px_rgba(124,92,255,0.5)]">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Notifications & Follow Requests */}
        <button
          type="button"
          onClick={openNotificationsDrawer}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-white/[0.04] hover:text-zinc-100"
        >
          <span className="flex items-center gap-2.5">
            <Bell className="h-4 w-4" strokeWidth={2} />
            Notifications
          </span>
          {unreadNotificationsCount > 0 && (
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F5C518] px-1.5 text-xs font-extrabold text-[#0F1014] shadow-[0_0_10px_rgba(245,197,24,0.45)]">
              {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
            </span>
          )}
        </button>
      </div>

      {/* Bottom Utility Links & Current User */}
      <div className="space-y-1.5 border-t border-white/[0.07] pt-3.5">
        <Link
          href="/settings"
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
            isActive("/settings")
              ? "bg-[#F5C518]/12 text-[#F5C518] ring-1 ring-[#F5C518]/25"
              : "text-zinc-300 hover:bg-white/[0.04] hover:text-zinc-100"
          )}
        >
          <Settings className="h-4 w-4" />
          Settings
        </Link>

        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-[#0F1014]/70 px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:border-white/15 hover:text-zinc-200"
        >
          <span className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            {isLiveSupabase
              ? supabaseUserEmail
                ? "Live Sync"
                : "Sign In"
              : "Not Configured"}
          </span>
          <span
            className={`h-2 w-2 rounded-full ${
              isLiveSupabase && supabaseUserEmail
                ? "bg-emerald-400"
                : isLiveSupabase
                ? "bg-[#7C5CFF]"
                : "bg-[#F5C518]"
            }`}
          />
        </button>

        <Link
          href="/profile"
          className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-white/[0.04]"
        >
          <UserAvatar
            src={currentUser.avatarUrl}
            name={currentUser.displayName}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-[#F4F4F6]">
              {currentUser.displayName}
            </p>
            <p className="truncate text-xs text-[#7C5CFF]">
              @{currentUser.username}
            </p>
          </div>
        </Link>
      </div>
    </aside>
  );
}
