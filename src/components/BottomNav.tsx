"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, MessageCircle, Plus, User } from "lucide-react";
import { motion } from "framer-motion";
import { useCinebox } from "@/context/CineboxContext";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();
  const { setQuickActionOpen, totalUnreadMessages } = useCinebox();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center md:hidden">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto cinebox-glass flex w-full items-center justify-around px-3 py-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
      >
        <NavTab
          href="/"
          label="Home"
          active={isActive("/")}
          icon={<Home className="h-5 w-5" strokeWidth={2} />}
        />

        <NavTab
          href="/explore"
          label="Explore"
          active={isActive("/explore")}
          icon={<Compass className="h-5 w-5" strokeWidth={2} />}
        />

        {/* Central + Gold Pill Quick-Action Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setQuickActionOpen(true)}
          aria-label="Quick actions: Log movie, post story, or create list"
          className="flex h-11 w-14 items-center justify-center rounded-full bg-[#F5C518] text-[#0F1014] shadow-[0_6px_22px_rgba(245,197,24,0.38)] transition-colors hover:bg-[#ffd234]"
        >
          <Plus className="h-6 w-6" strokeWidth={2.6} />
        </motion.button>

        <NavTab
          href="/social"
          label="Social"
          active={isActive("/social")}
          badgeCount={totalUnreadMessages}
          icon={<MessageCircle className="h-5 w-5" strokeWidth={2} />}
        />

        <NavTab
          href="/profile"
          label="Profile"
          active={isActive("/profile")}
          icon={<User className="h-5 w-5" strokeWidth={2} />}
        />
      </nav>
    </div>
  );
}

function NavTab({
  href,
  label,
  active,
  icon,
  badgeCount = 0,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: React.ReactNode;
  badgeCount?: number;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "relative flex min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-2xl px-2.5 py-1.5 transition-colors",
        active ? "text-[#F5C518]" : "text-zinc-400 hover:text-[#F4F4F6]"
      )}
    >
      <div className="relative">
        {icon}
        {badgeCount > 0 && (
          <span className="absolute -top-1.5 -right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#7C5CFF] px-1 text-xs font-bold text-white shadow-[0_0_10px_rgba(124,92,255,0.6)]">
            {badgeCount > 9 ? "9+" : badgeCount}
          </span>
        )}
      </div>
      <span className="text-xs font-medium tracking-tight">{label}</span>
    </Link>
  );
}
