"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Star, Users } from "lucide-react";
import { useCinesay } from "@/context/CinesayContext";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "signup";

const INPUT_CLASS =
  "w-full h-11 bg-[#0F1014] border border-white/10 rounded-xl px-4 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#F5C518] transition-colors";

const OPPENHEIMER_POSTER =
  "https://image.tmdb.org/t/p/w185/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg";

const MOBILE_POSTERS = [
  "https://image.tmdb.org/t/p/w185/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
  "https://image.tmdb.org/t/p/w185/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
  "https://image.tmdb.org/t/p/w185/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
  "https://image.tmdb.org/t/p/w185/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
  "https://image.tmdb.org/t/p/w185/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
  "https://image.tmdb.org/t/p/w185/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg",
];

const ASPECT_METRICS = [
  { label: "Story", score: "9.5", widthClass: "w-[95%]" },
  { label: "Direction", score: "9.8", widthClass: "w-[98%]" },
  { label: "Sound", score: "9.6", widthClass: "w-[96%]" },
] as const;

export function AuthScreen({ initialMode }: { initialMode: AuthMode }) {
  const router = useRouter();
  const {
    signInWithSupabase,
    signUpWithSupabase,
    resetPasswordForEmail,
  } = useCinesay();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [posterFallback, setPosterFallback] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfoMsg(null);
    router.push(next === "login" ? "/login" : "/signup");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);

    const err =
      mode === "login"
        ? await signInWithSupabase(email, password)
        : await signUpWithSupabase(
            email,
            password,
            username.trim().replace(/^@/, ""),
            displayName.trim()
          );

    setLoading(false);
    if (err) {
      setError(err);
      return;
    }
    router.push("/");
  };

  const handleForgotPassword = async () => {
    setError(null);
    setInfoMsg(null);
    const err = await resetPasswordForEmail(email);
    if (err) {
      setError(err);
      return;
    }
    setInfoMsg(`Password reset email sent to ${email.trim()}.`);
  };

  const handleGoogleAuth = async () => {
    setError(null);
    setInfoMsg(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Google sign-in requires Supabase. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, then restart the dev server."
      );
      return;
    }
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/profile`,
      },
    });
    if (oauthErr) {
      setError(oauthErr.message);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-start justify-center overflow-hidden bg-[#0b0d12] p-4 font-sans text-white sm:p-6 md:items-center md:bg-[#0F1014] lg:p-8">
      {/* Illuminated Cinema Poster Gallery Backdrop (desktop/tablet) */}
      <div className="pointer-events-none absolute inset-0 hidden select-none overflow-hidden md:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/cinema-wall.jpg"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-left opacity-85"
        />
        {/* Warm golden top-left lens flare */}
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#F5C518]/18 blur-3xl" />
        {/* Smooth dark vignette blending posters into right auth canvas */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F1014]/25 via-[#0F1014]/65 to-[#0F1014]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F1014]/45 via-transparent to-[#0F1014]/85" />
      </div>

      {/* Mobile movie poster wall (vertical screens) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 select-none overflow-hidden md:hidden"
      >
        <div className="absolute inset-x-0 top-0 -rotate-6 scale-110 opacity-30">
          <div className="grid grid-cols-3 gap-2.5 px-3 pt-3">
            {MOBILE_POSTERS.map((src) => (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={src}
                src={src}
                alt=""
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.opacity = "0";
                }}
                className="aspect-[2/3] w-full rounded-md border border-white/10 bg-[#181A20] object-cover"
              />
            ))}
          </div>
        </div>
        {/* Golden ambient glow behind the brand */}
        <div className="absolute top-8 left-1/2 h-44 w-44 -translate-x-1/2 rounded-full bg-[#F5C518]/10 blur-3xl" />
        {/* Cinema gradient fading posters into dark behind the card */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0d12]/60 via-[#0b0d12]/85 to-[#0b0d12]" />
      </div>

      {/* Main Split-Screen Container */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 md:gap-10 lg:flex-row lg:items-center">
        {/* LEFT HALF: Brand, Editorial Headline & Floating Product Preview Card */}
        <div className="relative z-10 flex w-full flex-col justify-between p-0 pt-6 pb-4 md:p-12 lg:w-[60%] lg:p-16">
          {/* Brand Header (Top-Left on desktop, compact centered on mobile) */}
          <div className="flex flex-col items-center gap-2 text-center md:mb-10 md:flex-row md:gap-3 md:text-left lg:mb-14">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/app-icon.png"
              alt="Cinesay"
              className="h-11 w-11 shrink-0 rounded-xl object-contain shadow-lg ring-1 ring-white/10"
            />
            <div>
              <span className="block text-xl font-bold tracking-tight text-white leading-none md:text-2xl">
                Cinesay
              </span>
              <span className="mt-1 hidden text-xs text-[#F5C518] font-medium tracking-wide md:block">
                Social Film Diary
              </span>
            </div>
          </div>
          <p className="mt-2 text-center text-sm text-zinc-300 md:hidden">
            Review movies. Share with friends.
          </p>

          {/* Core Punchy Headline */}
          <div className="my-2 hidden md:block lg:my-6">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-none mb-2">
              Review movies.
            </h1>
            <p className="text-4xl md:text-5xl font-extrabold tracking-tight text-[#F5C518] leading-none mb-4">
              Share with friends.
            </p>
            <p className="text-sm text-zinc-300 font-normal leading-relaxed mb-8 max-w-md">
              Rate films, see what friends watch, and build your diary.
            </p>
          </div>

          {/* Floating Product Preview Card */}
          <div className="bg-[#181A20]/80 backdrop-blur-md border border-white/10 rounded-2xl p-4 max-w-md shadow-lg hidden flex-col gap-3 md:flex">
            <div className="flex items-start gap-3.5">
              {/* Mini Vertical Oppenheimer Poster */}
              <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0F1014] shadow-md">
                {!posterFallback ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={OPPENHEIMER_POSTER}
                    alt="Oppenheimer"
                    onError={() => setPosterFallback(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-amber-700/60 via-orange-950 to-[#0F1014] p-1 text-center">
                    <span className="text-[9px] font-extrabold tracking-wider text-amber-300 uppercase">
                      Oppenheimer
                    </span>
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                {/* Author Row + Shared Pill Badge */}
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-zinc-300">
                    Be the first to review it
                  </span>

                  <span className="shrink-0 bg-[#F5C518]/10 text-[#F5C518] text-[11px] font-medium px-2.5 py-1 rounded-full border border-[#F5C518]/20 flex items-center gap-1 whitespace-nowrap">
                    <Users className="h-3 w-3 shrink-0" />
                    Shared with Friends
                  </span>
                </div>

                {/* Title & 5 Gold Stars */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-white">
                    Oppenheimer (2023)
                  </span>
                  <div className="flex items-center gap-0.5" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-3 w-3 fill-[#F5C518] text-[#F5C518]"
                      />
                    ))}
                  </div>
                </div>

                {/* Review Snippet */}
                <p className="text-xs text-zinc-300 italic leading-snug">
                  &ldquo;Masterpiece. Unmatched tension and sound.&rdquo;
                </p>

                {/* Bottom Aspect Metrics */}
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  {ASPECT_METRICS.map((metric) => (
                    <div key={metric.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-zinc-300">
                        <span className="truncate">{metric.label}</span>
                        <span className="font-semibold text-white">
                          {metric.score}
                        </span>
                      </div>
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={cn(
                            "h-full rounded-full bg-[#F5C518] shadow-[0_0_8px_rgba(245,197,24,0.65)]",
                            metric.widthClass
                          )}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT HALF: Floating Frosted Auth Panel */}
        <div className="w-full lg:w-[40%] flex items-center justify-center relative z-10">
          <div className="mt-2 flex w-full max-w-[440px] flex-col gap-4 rounded-2xl border border-white/10 bg-[#14161d]/95 p-5 shadow-2xl backdrop-blur-md md:mt-0 md:gap-6 md:bg-[#181A20]/90 md:p-9 md:backdrop-blur-xl">
            {/* Pill Toggle Switcher */}
            <div className="bg-[#0F1014] p-1 rounded-xl border border-white/[0.08] grid grid-cols-2">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={cn(
                  "rounded-lg text-sm text-center transition-all",
                  mode === "login"
                    ? "bg-[#F5C518] text-black font-semibold py-2 shadow"
                    : "text-zinc-400 hover:text-white py-2 font-medium"
                )}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={cn(
                  "rounded-lg text-sm text-center transition-all",
                  mode === "signup"
                    ? "bg-[#F5C518] text-black font-semibold py-2 shadow"
                    : "text-zinc-400 hover:text-white py-2 font-medium"
                )}
              >
                Create Account
              </button>
            </div>

            {/* Form Content */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {mode === "login" ? "Welcome back" : "Join Cinesay"}
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  {mode === "login"
                    ? "Log in to your film diary"
                    : "Start reviewing films with friends"}
                </p>
              </div>

              {mode === "signup" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="signup-display-name"
                      className="block text-xs text-zinc-400 font-medium mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="signup-display-name"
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
                      htmlFor="signup-username"
                      className="block text-xs text-zinc-400 font-medium mb-1.5"
                    >
                      Username
                    </label>
                    <input
                      id="signup-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="@username"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs text-zinc-400 font-medium mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs text-zinc-400 font-medium mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "signup" ? 6 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className={cn(INPUT_CLASS, "pr-11")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {mode === "login" && (
                  <div className="mt-1.5 flex justify-end">
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs text-zinc-400 hover:text-[#F5C518] transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}
              </div>

              {error && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {error}
                </p>
              )}
              {infoMsg && (
                <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  {infoMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#F5C518] hover:bg-[#e5b714] text-black font-semibold rounded-xl text-sm transition-all shadow-[0_4px_16px_rgba(245,197,24,0.15)] disabled:opacity-50"
              >
                {loading
                  ? mode === "login"
                    ? "Logging in..."
                    : "Creating account..."
                  : mode === "login"
                  ? "Log In"
                  : "Create Account"}
              </button>
            </form>

            {/* Divider & Social */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center text-zinc-500 text-xs w-full before:flex-1 before:border-t before:border-white/10 before:mr-3 after:flex-1 after:border-t after:border-white/10 after:ml-3">
                or
              </div>

              <button
                type="button"
                onClick={handleGoogleAuth}
                className="w-full h-11 bg-[#0F1014] hover:bg-white/[0.04] border border-white/10 rounded-xl text-sm font-medium text-white flex items-center justify-center gap-2.5 transition-colors"
              >
                <svg
                  viewBox="0 0 48 48"
                  className="h-4 w-4 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#FFC107"
                    d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
                  />
                  <path
                    fill="#FF3D00"
                    d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
                  />
                  <path
                    fill="#4CAF50"
                    d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.228 44 24 44z"
                  />
                  <path
                    fill="#1976D2"
                    d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
                  />
                </svg>
                Continue with Google
              </button>
            </div>

            {/* Footer */}
            <p className="text-center text-xs text-zinc-400">
              New to Cinesay?{" "}
              <button
                type="button"
                onClick={() => switchMode(mode === "login" ? "signup" : "login")}
                className="font-semibold text-[#F5C518] hover:underline"
              >
                {mode === "login" ? "Create an account" : "Log in"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
