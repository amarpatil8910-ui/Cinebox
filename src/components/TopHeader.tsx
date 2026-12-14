"use client";

import React from "react";
import Link from "next/link";
import { Database } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";

export function TopHeader({
  subtitle,
  rightAction,
}: {
  subtitle?: string;
  rightAction?: React.ReactNode;
}) {
  const { isLiveSupabase, supabaseUserEmail, setAuthModalOpen } = useCinesay();

  return (
    <header className="mb-2 flex items-center justify-between gap-2 py-2 md:hidden">
      <Link href="/" className="flex items-center gap-2 group">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/app-icon.png"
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

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#181A20] px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:border-white/20 hover:text-[#F4F4F6]"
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
        {rightAction}
      </div>
    </header>
  );
}
