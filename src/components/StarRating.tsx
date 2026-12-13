"use client";

import React from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingDisplayProps {
  rating: number;
  size?: "sm" | "md" | "lg";
  showNumeric?: boolean;
  className?: string;
}

export function StarRatingDisplay({
  rating,
  size = "sm",
  showNumeric = false,
  className,
}: StarRatingDisplayProps) {
  const iconClass =
    size === "lg" ? "h-5 w-5" : size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";

  return (
    <div className={cn("inline-flex items-center gap-1", className)}>
      <div className="flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const full = rating >= starIndex;
          const half = !full && rating >= starIndex - 0.5;
          return (
            <span key={starIndex} className={cn("relative inline-block", iconClass)}>
              <Star className={cn(iconClass, "text-[#525866]/60")} strokeWidth={2} />
              {(full || half) && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: full ? "100%" : "50%" }}
                >
                  <Star
                    className={cn(iconClass, "text-[#F5C518] fill-[#F5C518]")}
                    strokeWidth={2}
                  />
                </span>
              )}
            </span>
          );
        })}
      </div>
      {showNumeric && (
        <span className="ml-1 text-xs font-semibold text-[#F5C518] md:text-sm">
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
}

interface HalfStarPickerProps {
  value: number;
  onChange: (next: number) => void;
}

export function HalfStarPicker({ value, onChange }: HalfStarPickerProps) {
  const [hoverVal, setHoverVal] = React.useState<number | null>(null);
  const activeVal = hoverVal ?? value;

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="flex items-center gap-1.5"
        onMouseLeave={() => setHoverVal(null)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const leftVal = star - 0.5;
          const rightVal = star;
          const full = activeVal >= rightVal;
          const half = !full && activeVal >= leftVal;

          return (
            <div key={star} className="relative h-9 w-9 cursor-pointer select-none">
              <Star
                className="h-9 w-9 text-[#525866]/50 transition-transform"
                strokeWidth={1.75}
              />
              {(full || half) && (
                <span
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                  style={{ width: full ? "100%" : "50%" }}
                >
                  <Star
                    className="h-9 w-9 text-[#F5C518] fill-[#F5C518] drop-shadow-[0_0_8px_rgba(245,197,24,0.35)]"
                    strokeWidth={1.75}
                  />
                </span>
              )}
              {/* Left half click target */}
              <button
                type="button"
                aria-label={`Rate ${leftVal} stars`}
                onMouseEnter={() => setHoverVal(leftVal)}
                onClick={() => onChange(leftVal)}
                className="absolute inset-y-0 left-0 w-1/2 focus:outline-none"
              />
              {/* Right half click target */}
              <button
                type="button"
                aria-label={`Rate ${rightVal} stars`}
                onMouseEnter={() => setHoverVal(rightVal)}
                onClick={() => onChange(rightVal)}
                className="absolute inset-y-0 right-0 w-1/2 focus:outline-none"
              />
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-2 text-xs md:text-sm">
        <span className="text-sm font-semibold text-[#F5C518] md:text-base">
          {activeVal.toFixed(1)} / 5.0
        </span>
        <span className="text-zinc-400">• Tap left/right side of a star for half-stars</span>
      </div>
    </div>
  );
}
