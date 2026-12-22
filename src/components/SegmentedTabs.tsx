"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SegmentedTab {
  key: string;
  label: React.ReactNode;
}

interface SegmentedTabsProps {
  tabs: SegmentedTab[];
  activeKey: string;
  onChange: (key: string) => void;
  wrapperClassName?: string;
  chipClassName?: string;
}

export function SegmentedTabs({
  tabs,
  activeKey,
  onChange,
  wrapperClassName,
  chipClassName,
}: SegmentedTabsProps) {
  return (
    <div
      role="group"
      aria-label="Segmented tabs"
      className={cn("grid w-full grid-cols-2 gap-2", wrapperClassName)}
    >
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
          aria-pressed={activeKey === tab.key}
          className={cn(
            "flex h-10 min-w-0 items-center justify-center rounded-full px-2 py-2 text-center text-[11px] font-semibold whitespace-nowrap transition-colors border",
            chipClassName,
            activeKey === tab.key
              ? "border-transparent bg-[#F5C518] text-[#0F1014]"
              : "border-white/10 bg-[#181A20] text-zinc-300 hover:text-white"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
