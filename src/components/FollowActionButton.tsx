"use client";

import React from "react";
import { Clock, UserCheck, UserPlus } from "lucide-react";
import { FollowStatus } from "@/types/cinebox";
import { cn } from "@/lib/utils";

interface FollowActionButtonProps {
  status: FollowStatus;
  onClick: () => void;
  size?: "sm" | "md";
  className?: string;
}

export function FollowActionButton({
  status,
  onClick,
  size = "md",
  className,
}: FollowActionButtonProps) {
  const paddingClass =
    size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-xs md:text-sm";
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <button
      type="button"
      onClick={onClick}
      title={
        status === "requested"
          ? "Click to cancel follow request"
          : status === "following"
          ? "Click to unfollow"
          : "Send follow request"
      }
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full font-bold transition-all",
        paddingClass,
        status === "none" &&
          "bg-[#F5C518] text-[#0F1014] shadow-[0_4px_14px_rgba(245,197,24,0.28)] hover:bg-[#ffd234]",
        status === "requested" &&
          "border border-white/15 bg-[#0F1014] text-[#9CA3AF] hover:border-rose-400/40 hover:text-rose-300",
        status === "following" &&
          "border border-white/15 bg-[#181A20] text-[#F4F4F6] hover:border-rose-400/40 hover:text-rose-300",
        className
      )}
    >
      {status === "none" && (
        <>
          <UserPlus className={iconClass} />
          <span>+ Follow</span>
        </>
      )}
      {status === "requested" && (
        <>
          <Clock className={iconClass} />
          <span>Requested</span>
        </>
      )}
      {status === "following" && (
        <>
          <UserCheck className={iconClass} />
          <span>Following</span>
        </>
      )}
    </button>
  );
}
