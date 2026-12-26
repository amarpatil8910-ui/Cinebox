"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, Plus, User } from "lucide-react";
import { motion } from "framer-motion";
import { useCinesay } from "@/context/CinesayContext";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();
  const { setQuickActionOpen } = useCinesay();

  if (pathname === "/popular") return null;

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center md:hidden">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto cinesay-glass flex h-14 w-full items-center justify-around px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
      >
        <NavTab
          href="/"
          label="Home"
          active={isActive("/")}
          icon={<Home className="h-6 w-6" strokeWidth={2} />}
        />

        <NavTab
          href="/explore"
          label="Explore"
          active={isActive("/explore")}
          icon={<Compass className="h-6 w-6" strokeWidth={2} />}
        />

        {/* Central + Gold Pill Quick-Action Button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setQuickActionOpen(true)}
          aria-label="Log a film"
          className="flex h-11 w-14 items-center justify-center rounded-full bg-[#F5C518] text-[#0F1014] shadow-[0_6px_22px_rgba(245,197,24,0.38)] transition-colors hover:bg-[#ffd234]"
        >
          <Plus className="h-6 w-6" strokeWidth={2.6} />
        </motion.button>

        <NavTab
          href="/reviews"
          label="Activity"
          active={pathname === "/reviews"}
          icon={<ClapperPlayIcon className="h-6 w-6" />}
        />

        <NavTab
          href="/profile"
          label="Profile"
          active={isActive("/profile")}
          icon={<User className="h-6 w-6" strokeWidth={2} />}
        />
      </nav>
    </div>
  );
}

function ClapperPlayIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Clapperboard outer frame */}
      <rect x="3" y="5" width="18" height="15" rx="2" />
      {/* Top clap divider line */}
      <path d="M3 10h18" />
      {/* Evenly spaced diagonal clap stripes */}
      <path d="M7.5 5L10.5 10" />
      <path d="M13.5 5L16.5 10" />
      {/* Perfectly centered play triangle inside the lower body */}
      <polygon points="10.5 12.7 15 15 10.5 17.3 10.5 12.7" />
    </svg>
  );
}
function NavTab({
  href,
  label,
  active,
  icon,
  badgeCount = 0,
  onClick,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: React.ReactNode;
  badgeCount?: number;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={label}
      className={cn(
        "relative flex min-w-[60px] flex-col items-center justify-center rounded-2xl px-2.5 py-1.5 transition-colors",
        active
          ? "text-[#F5C518] drop-shadow-[0_0_8px_rgba(245,197,24,0.45)]"
          : "text-white/60 hover:text-white"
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
      <span className="mt-0.5 text-[10px] font-medium leading-none">{label}</span>
    </Link>
  );
}
