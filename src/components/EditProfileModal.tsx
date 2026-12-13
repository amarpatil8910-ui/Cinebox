"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Check, Sparkles, X } from "lucide-react";
import { useCinebox } from "@/context/CineboxContext";
import { UserAvatar } from "@/components/UserAvatar";
import {
  GENRE_PREFERENCE_OPTIONS,
  PRESET_AVATARS,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EditProfileModal({ isOpen, onClose }: EditProfileModalProps) {
  return (
    <AnimatePresence>
      {isOpen && <EditProfileModalBody onClose={onClose} />}
    </AnimatePresence>
  );
}

function EditProfileModalBody({ onClose }: { onClose: () => void }) {
  const { currentUser, updateProfile, uploadAvatar, showToast } = useCinebox();

  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [username, setUsername] = useState(currentUser.username);
  const [bio, setBio] = useState(currentUser.bio);
  const [avatarUrl, setAvatarUrl] = useState(currentUser.avatarUrl);
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>(
    currentUser.favoriteGenres
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedUsername = username.trim().replace(/^@/, "");
  const usernameValid = /^[a-zA-Z0-9_]{3,20}$/.test(normalizedUsername);
  const displayNameValid = displayName.trim().length >= 2;

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Invalid file", "Please choose a PNG, JPG, or WebP image");
      return;
    }
    setUploadingAvatar(true);
    const nextUrl = await uploadAvatar(file);
    setAvatarUrl(nextUrl);
    setUploadingAvatar(false);
  };

  const toggleGenre = (genre: string) => {
    setFavoriteGenres((prev) =>
      prev.includes(genre) ? prev.filter((g) => g !== genre) : [...prev, genre]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayNameValid || !usernameValid) return;
    setSavingProfile(true);
    await updateProfile({
      displayName,
      username: normalizedUsername,
      bio,
      avatarUrl,
      favoriteGenres,
    });
    setSavingProfile(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm"
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Edit Profile"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        className="relative z-10 w-[95vw] max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#181A20] p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#F5C518]" />
            <h2 className="text-lg font-extrabold tracking-tight text-white md:text-xl">
              Edit Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile modal"
            className="rounded-full bg-white/5 p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5">
          {/* Avatar Upload + Preset Picker */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative mx-auto shrink-0 sm:mx-0">
              <UserAvatar
                src={avatarUrl}
                name={displayName}
                size="xl"
                className="ring-2 ring-[#F5C518]/70"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                aria-label="Upload profile photo"
                className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#F5C518] text-[#0F1014] shadow-lg ring-2 ring-[#181A20] transition-transform hover:scale-105"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarFileChange}
                className="hidden"
              />
            </div>

            <div className="flex-1">
              <p className="mb-2.5 text-xs font-semibold text-white md:text-sm">
                {uploadingAvatar
                  ? "Uploading photo..."
                  : "Upload your photo or pick a portrait / initials"}
              </p>
              <div className="flex flex-wrap gap-2">
                {PRESET_AVATARS.map((preset) => {
                  const selected = avatarUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarUrl(preset.url)}
                      title={preset.label}
                      className={cn(
                        "relative rounded-full transition-all",
                        selected
                          ? "scale-105 ring-2 ring-[#F5C518]"
                          : "opacity-75 hover:opacity-100"
                      )}
                    >
                      <UserAvatar
                        src={preset.url}
                        name={displayName}
                        size="md"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Display Name & Username */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300 md:text-sm">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2.5 text-base text-white placeholder-zinc-400 focus:border-[#F5C518]/60 focus:outline-none"
              />
              {!displayNameValid && (
                <p className="mt-1 text-xs text-rose-400">
                  Minimum 2 characters required.
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300 md:text-sm">
                Username
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-[#7C5CFF]">
                  @
                </span>
                <input
                  type="text"
                  required
                  value={username.replace(/^@/, "")}
                  onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ""))}
                  placeholder="username"
                  className={cn(
                    "w-full rounded-xl border bg-[#0F1014] py-2.5 pr-9 pl-8 text-base text-white placeholder-zinc-400 focus:outline-none",
                    usernameValid
                      ? "border-white/10 focus:border-[#F5C518]/60"
                      : "border-rose-500/60"
                  )}
                />
                {usernameValid && (
                  <Check className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-emerald-400" />
                )}
              </div>
              <p
                className={cn(
                  "mt-1 text-xs",
                  usernameValid ? "text-zinc-300" : "text-rose-400"
                )}
              >
                {usernameValid
                  ? `Profile URL: cinebox.app/@${normalizedUsername.toLowerCase()}`
                  : "Use 3–20 letters, numbers, or underscores only."}
              </p>
            </div>
          </div>

          {/* Bio with 150-char Counter */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-300 md:text-sm">Bio</label>
              <span
                className={cn(
                  "text-xs font-medium",
                  bio.length >= 140 ? "text-[#F5C518]" : "text-zinc-300"
                )}
              >
                {bio.length} / 150
              </span>
            </div>
            <textarea
              rows={2}
              maxLength={150}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell friends what cinema moves you..."
              className="w-full resize-none rounded-xl border border-white/10 bg-[#0F1014] p-3 text-base leading-relaxed text-zinc-100 placeholder-zinc-400 focus:border-[#F5C518]/60 focus:outline-none"
            />
          </div>

          {/* Favorite Genres Multi-Select */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-zinc-300 md:text-sm">
              Favorite Genres (shapes your % Taste Match)
            </label>
            <div className="flex flex-wrap gap-2">
              {GENRE_PREFERENCE_OPTIONS.map((genre) => {
                const active = favoriteGenres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => toggleGenre(genre)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all md:text-sm",
                      active
                        ? "bg-[#7C5CFF] text-white shadow-[0_0_12px_rgba(124,92,255,0.35)]"
                        : "border border-white/[0.08] bg-[#0F1014] text-zinc-300 hover:text-white"
                    )}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Actions: Cancel + Save Changes */}
          <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-white/10 bg-[#0F1014] px-5 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProfile || !displayNameValid || !usernameValid}
              className="rounded-2xl bg-[#F5C518] px-6 py-2.5 text-sm font-bold text-[#0F1014] shadow-[0_6px_20px_rgba(245,197,24,0.28)] transition-all hover:bg-[#ffd234] disabled:opacity-45"
            >
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
