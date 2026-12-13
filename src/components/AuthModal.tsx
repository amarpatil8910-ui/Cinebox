"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Database, Lock, X } from "lucide-react";
import { useCinebox } from "@/context/CineboxContext";

export function AuthModal() {
  const router = useRouter();
  const {
    isAuthModalOpen,
    setAuthModalOpen,
    isLiveSupabase,
    supabaseUserEmail,
    signInWithSupabase,
    signUpWithSupabase,
    signOutSupabase,
  } = useCinebox();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const err =
      mode === "signin"
        ? await signInWithSupabase(email, password)
        : await signUpWithSupabase(email, password, username, displayName);
    setLoading(false);
    if (err) setError(err);
  };

  return (
    <AnimatePresence>
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAuthModalOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="relative z-10 w-[95vw] max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl border border-white/10 bg-[#181A20] p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-[#F5C518]" />
                <h2 className="text-lg font-bold tracking-tight text-[#F4F4F6]">
                  Supabase Sync
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="rounded-full bg-white/5 p-2 text-[#9CA3AF] hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!isLiveSupabase ? (
              <div className="space-y-3 rounded-2xl border border-white/[0.06] bg-[#0F1014] p-4 text-sm text-zinc-400">
                <p className="font-semibold text-[#F4F4F6]">
                  Running in Seeded Demo Mode
                </p>
                <p className="leading-relaxed">
                  Add <code className="text-[#F5C518]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code className="text-[#F5C518]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
                  <code className="text-[#F4F4F6]">.env.local</code>, then run{" "}
                  <code className="text-[#F4F4F6]">supabase/schema.sql</code> to enable live
                  PostgreSQL + Realtime Chat.
                </p>
                <div className="flex gap-2.5 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setAuthModalOpen(false)}
                    className="flex-1 rounded-xl bg-[#F5C518] py-2 text-center text-xs font-bold text-[#0F1014] hover:bg-[#ffd234]"
                  >
                    Open Login Screen
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOutSupabase();
                      setAuthModalOpen(false);
                      router.push("/login");
                    }}
                    className="flex-1 rounded-xl border border-white/10 bg-[#181A20] py-2 text-xs font-semibold text-zinc-200 hover:bg-white/5"
                  >
                    Exit Demo Mode
                  </button>
                </div>
              </div>
            ) : supabaseUserEmail ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm leading-relaxed text-emerald-200">
                  Signed in as <strong>{supabaseUserEmail}</strong>. Live database &amp;
                  Realtime subscriptions are active.
                </div>
                <button
                  type="button"
                  onClick={signOutSupabase}
                  className="w-full rounded-xl border border-white/10 bg-[#0F1014] py-2.5 text-sm font-semibold text-[#F4F4F6] hover:bg-white/5"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="flex rounded-xl bg-[#0F1014] p-1">
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold md:text-sm ${
                      mode === "signin"
                        ? "bg-[#181A20] text-[#F5C518]"
                        : "text-zinc-400"
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("signup")}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold md:text-sm ${
                      mode === "signup"
                        ? "bg-[#181A20] text-[#F5C518]"
                        : "text-zinc-400"
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {mode === "signup" && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Display Name"
                      className="rounded-xl border border-white/10 bg-[#0F1014] px-3 py-2 text-sm text-[#F4F4F6] placeholder-zinc-500"
                    />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="username"
                      className="rounded-xl border border-white/10 bg-[#0F1014] px-3 py-2 text-sm text-[#F4F4F6] placeholder-zinc-500"
                    />
                  </div>
                )}

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder-zinc-500"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-xl border border-white/10 bg-[#0F1014] px-3.5 py-2.5 text-sm text-[#F4F4F6] placeholder-zinc-500"
                />

                {error && <p className="text-xs text-rose-400 md:text-sm">{error}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#F5C518] py-2.5 text-sm font-bold text-[#0F1014]"
                >
                  <Lock className="h-4 w-4" />
                  {loading
                    ? "Connecting..."
                    : mode === "signin"
                    ? "Sign In"
                    : "Create Cinebox Account"}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
