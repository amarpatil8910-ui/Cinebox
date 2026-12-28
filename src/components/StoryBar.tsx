"use client";

import React, { useMemo } from "react";
import { Plus } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { UserAvatar } from "@/components/UserAvatar";
import { cn } from "@/lib/utils";

export function StoryBar() {
  const { currentUser, stories, openStoryViewer, openStoryModal } = useCinesay();

  // Group active stories by user_id, sorting each user's stories chronologically.
  const grouped = useMemo(() => {
    const map = new Map<string, typeof stories>();
    for (const s of stories) {
      const key = s.userId;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    for (const arr of map.values()) {
      arr.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() -
          new Date(b.createdAt).getTime()
      );
    }
    return map;
  }, [stories]);

  const ownStories = grouped.get(currentUser.id) ?? [];
  const friendGroups = Array.from(grouped.entries()).filter(
    ([uid]) => uid !== currentUser.id
  );

  const openFirstOwn = () => {
    if (ownStories.length > 0) openStoryViewer(ownStories[0].id);
    else openStoryModal(null);
  };

  return (
    <section aria-label="24-hour Watching Now stories" className="pt-2 pb-2.5 border-b border-white/[0.07]">
      <div className="mb-1.5 flex items-center justify-between px-0.5">
        <h2 className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
          Watching Now • 24h
        </h2>
        <span className="text-xs font-medium text-[#7C5CFF]">
          {grouped.size} active
        </span>
      </div>

      <div className="no-scrollbar flex items-start gap-3 overflow-x-auto pb-0.5">
        {/* Your Story circle (merged with own stories) */}
        <div className="group flex w-[72px] shrink-0 flex-col items-center gap-1 md:w-14">
          <div className="relative">
            <button
              type="button"
              onClick={openFirstOwn}
              className="flex h-14 w-14 items-center justify-center rounded-full transition-transform group-hover:scale-105 md:h-11 md:w-11"
            >
              <div
                className={cn(
                  "relative h-full w-full rounded-full p-[2px]",
                  ownStories.length > 0
                    ? ownStories.some((s) => !s.viewed)
                      ? "bg-gradient-to-tr from-[#7C5CFF] via-[#9D85FF] to-[#F5C518] shadow-[0_0_12px_rgba(124,92,255,0.4)]"
                      : "bg-white/15"
                    : "border border-dashed border-[#7C5CFF]/60 bg-[#181A20]"
                )}
              >
                <div className="h-full w-full overflow-hidden rounded-full bg-[#181A20] p-[1.5px]">
                  <UserAvatar
                    src={currentUser.avatarUrl}
                    name={currentUser.displayName}
                    className="h-full w-full ring-0"
                  />
                </div>
              </div>
            </button>
            {/* + badge to add another story */}
            <button
              type="button"
              onClick={() => openStoryModal(null)}
              aria-label="Add story"
              className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#7C5CFF] text-white ring-2 ring-[#0F1014] md:h-4 md:w-4"
            >
              <Plus className="h-3 w-3" strokeWidth={2.75} />
            </button>
          </div>
          <span className="mt-1 w-full truncate text-center text-[11px] font-medium text-zinc-400 group-hover:text-zinc-200">
            Your Story
          </span>
        </div>

        {/* One circle per friend */}
        {friendGroups.map(([uid, userStories]) => {
          const first = userStories[0];
          const user = first.user;
          const viewed = userStories.every((s) => s.viewed);
          return (
            <button
              key={uid}
              type="button"
              onClick={() => openStoryViewer(first.id)}
              className="group flex w-[72px] shrink-0 flex-col items-center gap-1 md:w-14"
            >
              <div
                className={cn(
                  "relative h-16 w-16 rounded-full p-[2px] transition-transform group-hover:scale-105 md:h-11 md:w-11",
                  viewed
                    ? "bg-white/15"
                    : "bg-gradient-to-tr from-[#7C5CFF] via-[#9D85FF] to-[#F5C518] shadow-[0_0_12px_rgba(124,92,255,0.4)]"
                )}
              >
                <div className="h-full w-full overflow-hidden rounded-full bg-[#0F1014] p-[1.5px]">
                  <UserAvatar
                    src={user.avatarUrl}
                    name={user.displayName}
                    className="h-full w-full ring-0"
                  />
                </div>
                <span className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#181A20] text-[10px] ring-2 ring-[#0F1014] md:h-4 md:w-4">
                  {first.emoji}
                </span>
              </div>
              <span className="w-full truncate text-center text-[11px] font-medium text-zinc-200">
                {user.displayName.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}