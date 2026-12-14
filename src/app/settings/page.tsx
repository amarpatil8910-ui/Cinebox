"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  ChevronDown,
  ChevronRight,
  Download,
  EyeOff,
  FileSpreadsheet,
  Globe,
  KeyRound,
  Lock,
  LogOut,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { TopHeader } from "@/components/TopHeader";
import { UserAvatar } from "@/components/UserAvatar";
import {
  DmPermission,
  StoryVisibility,
  StreamingRegion,
} from "@/types/cinesay";
import { cn, formatRelativeTime } from "@/lib/utils";

function SwitchToggle({
  checked,
  onChange,
  label,
  accent = "gold",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  accent?: "gold" | "violet";
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus:outline-none",
        checked
          ? accent === "violet"
            ? "border-[#7C5CFF] bg-[#7C5CFF]"
            : "border-[#F5C518] bg-[#F5C518]"
          : "border-white/10 bg-[#0F1014]"
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 transform rounded-full transition-transform duration-200",
          checked
            ? accent === "violet"
              ? "translate-x-6 bg-white"
              : "translate-x-6 bg-[#0F1014]"
            : "translate-x-1 bg-[#9CA3AF]"
        )}
      />
    </button>
  );
}

type SettingsSection = "privacy" | "preferences" | "security";

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sectionParam = searchParams.get("section");
  const section: SettingsSection | null =
    sectionParam === "privacy" ||
    sectionParam === "preferences" ||
    sectionParam === "security"
      ? sectionParam
      : null;

  const {
    currentUser,
    settings,
    reviews,
    watchlist,
    updateSettings,
    unblockUser,
    changePassword,
    signOutSupabase,
    deleteAccount,
    showToast,
  } = useCinesay();

  // Security & Danger Zone State
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  const [blockedOpen, setBlockedOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }
    setChangingPassword(true);
    const err = await changePassword(newPassword);
    setChangingPassword(false);
    if (err) {
      setPasswordError(err);
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    setPasswordOpen(false);
  };

  // Export My Film Data (.json or .csv)
  const myDiary = useMemo(
    () => reviews.filter((r) => r.userId === currentUser.id),
    [reviews, currentUser.id]
  );

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: currentUser,
      diaryLogs: myDiary.map((r) => ({
        movieId: r.movie.id,
        title: r.movie.title,
        releaseDate: r.movie.release_date,
        rating: r.rating,
        tags: r.tags || {},
        watchedDate: r.watchedDate,
        isRewatch: r.isRewatch,
        hasSpoiler: r.hasSpoiler,
        review: r.reviewText,
      })),
      watchlist: watchlist.map((m) => ({
        movieId: m.id,
        title: m.title,
        releaseDate: m.release_date,
      })),
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `cinesay-${currentUser.username}-film-data.json`,
      "application/json"
    );
    showToast("Exported JSON", `${myDiary.length} logs & ${watchlist.length} watchlist items`, "gold");
  };

  const handleExportCsv = () => {
    const escapeCsv = (val: string | number | boolean) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const rows = [
      ["Type", "Movie", "Year", "Rating", "Watched Date", "Rewatch", "Review"].join(","),
      ...myDiary.map((r) =>
        [
          "Diary",
          escapeCsv(r.movie.title),
          escapeCsv((r.movie.release_date || "").slice(0, 4)),
          r.rating,
          escapeCsv(r.watchedDate),
          r.isRewatch,
          escapeCsv(r.reviewText),
        ].join(",")
      ),
      ...watchlist.map((m) =>
        [
          "Watchlist",
          escapeCsv(m.title),
          escapeCsv((m.release_date || "").slice(0, 4)),
          "",
          "",
          "",
          "",
        ].join(",")
      ),
    ];
    downloadFile(
      rows.join("\n"),
      `cinesay-${currentUser.username}-film-data.csv`,
      "text/csv;charset=utf-8;"
    );
    showToast("Exported CSV", "Ready for Excel or Letterboxd import", "gold");
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirmText !== "DELETE") return;
    await deleteAccount();
    setDeleteModalOpen(false);
    router.push("/login");
  };

  const hubCards: Array<{
    section: SettingsSection;
    title: string;
    subtitle: string;
    badgeClass: string;
    icon: React.ReactNode;
  }> = [
    {
      section: "privacy",
      title: "Privacy & Social Controls",
      subtitle:
        "Manage profile visibility, 24h story viewers, and friend requests",
      badgeClass:
        "bg-indigo-500/10 border-indigo-500/20 text-indigo-400",
      icon: <Shield className="h-5 w-5" />,
    },
    {
      section: "preferences",
      title: "App Preferences & Notifications",
      subtitle:
        "Control alerts for friend reviews, comments, and watch activity",
      badgeClass: "bg-[#F5C518]/10 border-[#F5C518]/20 text-[#F5C518]",
      icon: <Bell className="h-5 w-5" />,
    },
    {
      section: "security",
      title: "Account & Security",
      subtitle:
        "Update email, password, connected Google account, and active sessions",
      badgeClass:
        "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
      icon: <Lock className="h-5 w-5" />,
    },
  ];

  const backButton = (
    <button
      type="button"
      onClick={() => router.push("/settings")}
      className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-300 transition-colors hover:text-white"
    >
      <ArrowLeft className="h-4 w-4" />
      Back to Settings
    </button>
  );

  const subScreenHeader = (
    badgeClass: string,
    icon: React.ReactNode,
    title: string,
    subtitle: string
  ) => (
    <div className="flex items-center gap-4">
      <span
        className={cn(
          "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border",
          badgeClass
        )}
      >
        {icon}
      </span>
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white">{title}</h1>
        <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>
      </div>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <TopHeader subtitle="Account & App Settings" />

      {section === "privacy" && (
        <>
          {backButton}
          {subScreenHeader(
            "bg-indigo-500/10 border-indigo-500/20 text-indigo-400",
            <Shield className="h-5 w-5" />,
            "Privacy & Social Controls",
            "Manage profile visibility, 24h story viewers, and friend requests"
          )}

          <div className="bg-[#181A20] border border-white/[0.08] rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-zinc-100 md:text-base">Private Account</p>
                <p className="text-xs leading-relaxed text-zinc-400 md:text-sm">
                  Require approval before new users can follow or view your diary logs.
                </p>
              </div>
              <SwitchToggle
                label="Private Account"
                checked={settings.isPrivate}
                onChange={(val) => {
                  updateSettings({ isPrivate: val });
                  showToast(
                    val ? "Account set to Private" : "Account set to Public",
                    undefined,
                    "violet"
                  );
                }}
              />
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-sm font-semibold text-zinc-100 md:text-base">
                  24-Hour Story Visibility
                </p>
                <p className="text-xs leading-relaxed text-zinc-400 md:text-sm">
                  Control who can view your &ldquo;Watching Now&rdquo; stories.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: "everyone", label: "Everyone" },
                    { key: "friends", label: "Friends Only" },
                    { key: "close_friends", label: "Close Friends" },
                  ] as Array<{ key: StoryVisibility; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      updateSettings({ storyVisibility: opt.key });
                      showToast("Story visibility updated", opt.label, "violet");
                    }}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-xs font-semibold transition-all md:text-sm",
                      settings.storyVisibility === opt.key
                        ? "border-[#7C5CFF] bg-[#7C5CFF]/20 text-[#C4B5FD]"
                        : "border-white/[0.06] bg-[#0F1014] text-zinc-400 hover:text-[#F4F4F6]"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-zinc-100 md:text-base">
                  Direct Message Permissions
                </p>
                <p className="text-xs leading-relaxed text-zinc-400 md:text-sm">
                  Choose who can send you movie recommendations and chats.
                </p>
              </div>
              <div className="inline-flex shrink-0 rounded-xl border border-white/[0.06] bg-[#0F1014] p-1">
                {(
                  [
                    { key: "friends", label: "Friends Only" },
                    { key: "anyone", label: "Anyone" },
                  ] as Array<{ key: DmPermission; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      updateSettings({ dmPermission: opt.key });
                      showToast("DM permissions updated", opt.label);
                    }}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors md:text-sm",
                      settings.dmPermission === opt.key
                        ? "bg-[#181A20] text-[#F5C518]"
                        : "text-zinc-400 hover:text-[#F4F4F6]"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#7C5CFF]" />
                <div>
                  <p className="text-sm font-semibold text-zinc-100 md:text-base">
                    Default Spoiler Protection
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-400 md:text-sm">
                    Automatically blur all spoiler-tagged reviews and chat messages by default.
                  </p>
                </div>
              </div>
              <SwitchToggle
                label="Default Spoiler Protection"
                accent="violet"
                checked={settings.defaultSpoilerProtection}
                onChange={(val) => {
                  updateSettings({ defaultSpoilerProtection: val });
                  showToast(
                    val ? "Spoiler Protection enabled" : "Spoilers unblurred by default",
                    undefined,
                    "violet"
                  );
                }}
              />
            </div>
          </div>
        </>
      )}

      {section === "preferences" && (
        <>
          {backButton}
          {subScreenHeader(
            "bg-[#F5C518]/10 border-[#F5C518]/20 text-[#F5C518]",
            <Bell className="h-5 w-5" />,
            "App Preferences & Notifications",
            "Control alerts for friend reviews, comments, and watch activity"
          )}

          <div className="bg-[#181A20] border border-white/[0.08] rounded-2xl p-6 space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#F5C518]" />
                <div>
                  <p className="text-sm font-semibold text-zinc-100 md:text-base">
                    Streaming Region
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-400 md:text-sm">
                    Matches TMDB &ldquo;Where to Watch&rdquo; badges to your country.
                  </p>
                </div>
              </div>
              <select
                value={settings.streamingRegion}
                onChange={(e) => {
                  const region = e.target.value as StreamingRegion;
                  updateSettings({ streamingRegion: region });
                  showToast("Streaming region updated", `Region set to ${region}`, "gold");
                }}
                aria-label="Streaming region"
                className="rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2 text-xs font-semibold text-[#F4F4F6] focus:border-[#F5C518]/60 focus:outline-none md:text-sm"
              >
                <option value="IN">India (IN)</option>
                <option value="US">United States (US)</option>
                <option value="GB">United Kingdom (GB)</option>
                <option value="GLOBAL">Global (All Providers)</option>
              </select>
            </div>

            {(
              [
                {
                  key: "newFollowers",
                  title: "New Friend Followers",
                  desc: "Alert when someone follows your film diary.",
                },
                {
                  key: "directChats",
                  title: "Direct Chat & Shared Movies",
                  desc: "Instant pings for 1-on-1 messages and movie cards.",
                },
                {
                  key: "storyReplies",
                  title: "Story Replies",
                  desc: "Notify when friends reply to your 24h Watching Now story.",
                },
                {
                  key: "reviewLikes",
                  title: "Review Likes",
                  desc: "Alert when friends like or comment on your reviews.",
                },
              ] as const
            ).map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-zinc-100 md:text-base">{item.title}</p>
                  <p className="text-xs leading-relaxed text-zinc-400 md:text-sm">{item.desc}</p>
                </div>
                <SwitchToggle
                  label={item.title}
                  checked={settings.notifications[item.key]}
                  onChange={(val) => {
                    updateSettings({
                      notifications: {
                        ...settings.notifications,
                        [item.key]: val,
                      },
                    });
                    showToast(`${item.title} ${val ? "enabled" : "muted"}`);
                  }}
                />
              </div>
            ))}
          </div>
        </>
      )}

      {section === "security" && (
        <>
          {backButton}
          {subScreenHeader(
            "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
            <Lock className="h-5 w-5" />,
            "Account & Security",
            "Update email, password, connected Google account, and active sessions"
          )}

          <div className="bg-[#181A20] border border-white/[0.08] rounded-2xl p-6 space-y-5">
            {/* Change Password Expandable */}
            <div>
              <button
                type="button"
                onClick={() => setPasswordOpen((p) => !p)}
                className="flex w-full items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <KeyRound className="h-4 w-4 text-zinc-400" />
                  <div>
                    <p className="text-sm font-semibold text-zinc-100 md:text-base">
                      Change Password
                    </p>
                    <p className="text-xs leading-relaxed text-zinc-400 md:text-sm">
                      Update your login password (min 8 characters).
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-[#9CA3AF] transition-transform",
                    passwordOpen && "rotate-180"
                  )}
                />
              </button>

              <AnimatePresence>
                {passwordOpen && (
                  <motion.form
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    onSubmit={handlePasswordSubmit}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 space-y-3 rounded-2xl border border-white/[0.06] bg-[#0F1014] p-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="New Password (8+ chars)"
                          className="rounded-xl border border-white/10 bg-[#181A20] px-3.5 py-2.5 text-base text-white placeholder-zinc-400 focus:border-[#F5C518]/60 focus:outline-none"
                        />
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm New Password"
                          className="rounded-xl border border-white/10 bg-[#181A20] px-3.5 py-2.5 text-base text-white placeholder-zinc-400 focus:border-[#F5C518]/60 focus:outline-none"
                        />
                      </div>
                      {passwordError && (
                        <p className="text-xs text-rose-400">{passwordError}</p>
                      )}
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={changingPassword}
                          className="rounded-xl bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0F1014] disabled:opacity-50"
                        >
                          {changingPassword ? "Updating..." : "Update Password"}
                        </button>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>

            {/* Blocked Users List */}
            <div>
              <button
                type="button"
                onClick={() => setBlockedOpen((p) => !p)}
                className="flex w-full items-center justify-between text-left"
              >
                <div className="flex items-center gap-3">
                  <UserX className="h-4 w-4 text-zinc-400" />
                  <div>
                    <p className="text-sm font-semibold text-zinc-100 md:text-base">
                      Blocked Users ({settings.blockedUsers.length})
                    </p>
                    <p className="text-xs leading-relaxed text-zinc-400 md:text-sm">
                      View or unblock restricted Cinesay accounts.
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-[#9CA3AF] transition-transform",
                    blockedOpen && "rotate-180"
                  )}
                />
              </button>

              <AnimatePresence>
                {blockedOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 space-y-2 rounded-2xl border border-white/[0.06] bg-[#0F1014] p-3">
                      {settings.blockedUsers.length === 0 ? (
                        <p className="py-3 text-center text-sm text-zinc-300">
                          You haven&apos;t blocked anyone.
                        </p>
                      ) : (
                        settings.blockedUsers.map((u) => (
                          <div
                            key={u.id}
                            className="flex items-center justify-between gap-3 rounded-xl bg-[#181A20] p-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <UserAvatar
                                src={u.avatarUrl}
                                name={u.displayName}
                                size="md"
                                className="h-9 w-9"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-base font-bold text-white">
                                  {u.displayName}
                                </p>
                                <p className="text-xs text-zinc-300">
                                  @{u.username} • {formatRelativeTime(u.blockedAt)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => unblockUser(u.id)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-[#0F1014] px-3 py-1 text-xs font-semibold text-[#F4F4F6] hover:border-emerald-400/50 hover:text-emerald-300"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              Unblock
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Export My Film Data */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Download className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                <div>
                  <p className="text-sm font-semibold text-zinc-100 md:text-base">
                    Export My Film Data
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-400 md:text-sm">
                    Download your Diary ({myDiary.length}), Ratings &amp; Watchlist (
                    {watchlist.length}).
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2 text-xs font-semibold text-[#F4F4F6] hover:border-[#F5C518]/50 hover:text-[#F5C518] md:text-sm"
                >
                  <Download className="h-3.5 w-3.5" />
                  .JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2 text-xs font-semibold text-[#F4F4F6] hover:border-[#F5C518]/50 hover:text-[#F5C518] md:text-sm"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  .CSV
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {!section && (
        <>
          {/* Back + Title */}
          <div className="mb-3 flex items-center justify-between py-1.5">
            <div className="flex items-center gap-3">
              <Link
                href="/profile"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#181A20] text-[#F4F4F6] transition-colors hover:border-white/25"
                aria-label="Back to profile"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h1 className="text-xl font-bold tracking-tight text-zinc-100">
                  Settings
                </h1>
                <p className="text-xs text-zinc-400">
                  Manage your privacy, streaming region &amp; account security.
                </p>
              </div>
            </div>
          </div>

          {hubCards.map((card) => (
            <section
              key={card.section}
              className="bg-[#181A20] border border-white/[0.08] hover:border-white/[0.14] rounded-2xl transition-all overflow-hidden"
            >
              <button
                type="button"
                onClick={() => router.push(`/settings?section=${card.section}`)}
                className="flex w-full items-center justify-between px-6 py-5 text-left transition-colors"
              >
                <div className="flex items-center gap-4">
                  <span
                    className={cn(
                      "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border",
                      card.badgeClass
                    )}
                  >
                    {card.icon}
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-white tracking-normal">
                      {card.title}
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">{card.subtitle}</p>
                  </div>
                </div>
                <span className="w-8 h-8 rounded-full bg-white/[0.04] flex items-center justify-center text-zinc-400">
                  <ChevronRight className="h-4 w-4" />
                </span>
              </button>
            </section>
          ))}

          <div className="flex items-center justify-between pt-4">
            <button
              type="button"
              onClick={() => {
                setDeleteConfirmText("");
                setDeleteModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-sm font-medium text-red-400 flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Delete Account
            </button>
            <button
              type="button"
              onClick={async () => {
                await signOutSupabase();
                router.push("/login");
              }}
              className="px-4 py-2.5 rounded-xl bg-[#181A20] hover:bg-white/[0.08] border border-white/10 text-sm font-medium text-white flex items-center gap-2"
            >
              <LogOut className="h-4 w-4" />
              Log Out
            </button>
          </div>

          {/* Delete Account Confirmation Modal */}
          <AnimatePresence>
            {deleteModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setDeleteModalOpen(false)}
                  className="fixed inset-0 bg-black/80 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 30, opacity: 0 }}
                  className="relative z-10 w-[95vw] max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border border-rose-500/30 bg-[#181A20] p-6 shadow-2xl"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-rose-400">
                      <AlertTriangle className="h-5 w-5" />
                      <h3 className="text-base font-bold text-[#F4F4F6]">
                        Delete Account Permanently
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteModalOpen(false)}
                      className="rounded-full bg-white/5 p-1.5 text-[#9CA3AF] hover:text-[#F4F4F6]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-sm leading-relaxed text-zinc-200 md:text-[15px]">
                    This removes your film diary, custom lists, watchlist, and messages.
                    Type <strong className="text-rose-300">DELETE</strong> below to confirm.
                  </p>

                  <input
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="Type DELETE to confirm"
                    className="mt-4 w-full rounded-xl border border-rose-500/30 bg-[#0F1014] px-3.5 py-2.5 text-base text-white placeholder-zinc-400 focus:border-rose-400 focus:outline-none"
                  />

                  <div className="mt-5 flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDeleteModalOpen(false)}
                      className="flex-1 rounded-xl border border-white/10 bg-[#0F1014] py-2.5 text-xs font-semibold text-[#F4F4F6] md:text-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleteConfirmText !== "DELETE"}
                      onClick={handleConfirmDelete}
                      className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white transition-opacity disabled:opacity-35 md:text-sm"
                    >
                      Delete Forever
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsContent />
    </Suspense>
  );
}
