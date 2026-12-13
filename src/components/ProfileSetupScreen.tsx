"use client";

import React, { useState } from "react";
import { useCinebox } from "@/context/CineboxContext";

const INPUT_CLASS =
  "w-full h-11 bg-[#0F1014] border border-white/10 rounded-xl px-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#F5C518] transition-colors";

export function ProfileSetupScreen() {
  const { currentUser, completeProfileSetup, signOutSupabase } = useCinebox();

  const [displayName, setDisplayName] = useState(currentUser.displayName);
  const [username, setUsername] = useState(currentUser.username);
  const [bio, setBio] = useState(currentUser.bio);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const err = await completeProfileSetup({ displayName, username, bio });
    setSaving(false);
    if (err) setError(err);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F1014] p-4">
      <div className="w-[95vw] max-w-lg rounded-3xl border border-white/10 bg-[#181A20] p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/app-icon.png"
            alt="Cinebox"
            className="h-11 w-11 shrink-0 rounded-xl object-contain shadow-lg ring-1 ring-white/10"
          />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              Set up your profile
            </h1>
            <p className="text-sm text-zinc-400">
              Almost there — tell Cinebox who you are.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="setup-display-name"
              className="mb-1.5 block text-xs font-medium text-zinc-400"
            >
              Display Name
            </label>
            <input
              id="setup-display-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your full name"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="setup-username"
              className="mb-1.5 block text-xs font-medium text-zinc-400"
            >
              Username
            </label>
            <input
              id="setup-username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/^@/, ""))}
              placeholder="@username"
              className={INPUT_CLASS}
            />
            <p className="mt-1 text-xs text-zinc-500">
              Letters, numbers and underscores — this is your unique @handle.
            </p>
          </div>

          <div>
            <label
              htmlFor="setup-bio"
              className="mb-1.5 block text-xs font-medium text-zinc-400"
            >
              Bio <span className="text-zinc-500">(optional)</span>
            </label>
            <textarea
              id="setup-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 150))}
              placeholder="What do you love watching?"
              rows={3}
              className="w-full resize-none rounded-xl border border-white/10 bg-[#0F1014] px-4 py-3 text-sm text-white placeholder-zinc-500 transition-colors focus:border-[#F5C518] focus:outline-none"
            />
            <p className="mt-1 text-right text-xs text-zinc-500">
              {bio.length}/150
            </p>
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="h-11 w-full rounded-xl bg-[#F5C518] text-sm font-semibold text-black shadow-[0_4px_16px_rgba(245,197,24,0.15)] transition-all hover:bg-[#e5b714] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save & Continue"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => void signOutSupabase()}
          className="mt-4 w-full text-center text-xs text-zinc-400 transition-colors hover:text-[#F5C518]"
        >
          Sign out and use a different account
        </button>
      </div>
    </div>
  );
}
