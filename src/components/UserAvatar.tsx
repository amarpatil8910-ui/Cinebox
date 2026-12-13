"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  src?: string | null;
  name: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  xs: "h-6 w-6 text-xs",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-20 w-20 text-xl",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatar({
  src,
  name,
  size = "md",
  className,
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const cleanSrc = src?.trim() || "";
  const isRenderablePhoto =
    Boolean(cleanSrc) &&
    !cleanSrc.includes("dicebear.com") &&
    failedSrc !== cleanSrc;

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#181A20] font-bold tracking-tight text-[#F5C518] ring-1 ring-white/10 select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      {isRenderablePhoto ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          key={cleanSrc}
          src={cleanSrc}
          alt={name}
          onError={() => setFailedSrc(cleanSrc)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-label={name}>{getInitials(name)}</span>
      )}
    </div>
  );
}
