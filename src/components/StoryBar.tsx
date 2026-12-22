"use client";

import React from "react";
import { Plus } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { UserAvatar } from "@/components/UserAvatar";
import { cn } from "@/lib/utils";

export function StoryBar() {
  const { currentUser, stories, openStoryViewer, openStoryModal } = useCinesay();

  return (
    <section aria-label="24-hour Watching Now stories" className="pt-2 pb-2.5 border-b border-white/[0.07]">
      <div className="mb-1.5 flex items-center justify-between px-0.5">
        <h2 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
          Watching Now • 24h
        </h2>
        <span className="text-xs font-medium text-[#7C5CFF]">
          {stories.length} active
        </span>
      </div>

      <div className="no-scrollbar flex items-start gap-3 overflow-x-auto pb-0.5">
        {/* Add Story Pill */}
        <button
          type="button"
          onClick={() => openStoryModal(null)}
          className="group flex w-[72px] shrink-0 flex-col items-center gap-1 md:w-14"
        >
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-[#7C5CFF]/60 bg-[#181A20] p-[2px] transition-transform group-hover:scale-105 md:h-11 md:w-11 md:p-0.5">
            <UserAvatar
              src={currentUser.avatarUrl}
              name={currentUser.displayName}
              className="h-full w-full opacity-80 ring-0"
            />
            <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#7C5CFF] text-white ring-2 ring-[#0F1014] md:h-4 md:w-4">
              <Plus className="h-3 w-3" strokeWidth={2.75} />
            </span>
          </div>
          <span className="mt-1 w-full truncate text-center text-[11px] font-medium text-zinc-400 group-hover:text-zinc-200">
            Your Story
          </span>
        </button>

        {/* Active Stories */}
        {stories.map((story) => (
          <button
            key={story.id}
            type="button"
            onClick={() => openStoryViewer(story.id)}
            className="group flex w-[72px] shrink-0 flex-col items-center gap-1 md:w-14"
          >
            <div
              className={cn(
                "relative h-16 w-16 rounded-full p-[2px] transition-transform group-hover:scale-105 md:h-11 md:w-11",
                story.viewed
                  ? "bg-white/15"
                  : "bg-gradient-to-tr from-[#7C5CFF] via-[#9D85FF] to-[#F5C518] shadow-[0_0_12px_rgba(124,92,255,0.4)]"
              )}
            >
              <div className="h-full w-full overflow-hidden rounded-full bg-[#0F1014] p-[1.5px]">
                <UserAvatar
                  src={
                    story.userId === currentUser.id
                      ? currentUser.avatarUrl
                      : story.user.avatarUrl
                  }
                  name={
                    story.userId === currentUser.id
                      ? currentUser.displayName
                      : story.user.displayName
                  }
                  className="h-full w-full ring-0"
                />
              </div>
              <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#181A20] text-[10px] ring-2 ring-[#0F1014] md:h-4 md:w-4">
                {story.emoji}
              </span>
            </div>
            <span className="w-full truncate text-center text-[11px] font-medium text-zinc-200">
              {story.user.displayName.split(" ")[0]}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
