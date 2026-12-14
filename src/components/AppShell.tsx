"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { DesktopSidebar } from "@/components/DesktopSidebar";
import { BottomNav } from "@/components/BottomNav";
import { ProfileSetupScreen } from "@/components/ProfileSetupScreen";
import { useCinesay } from "@/context/CinesayContext";

const AUTH_ROUTES = ["/login", "/signup"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { supabaseUserEmail, authInitialized, needsProfileSetup } =
    useCinesay();

  const isAuthRoute = AUTH_ROUTES.includes(pathname);
  const isAuthenticated = Boolean(supabaseUserEmail);

  useEffect(() => {
    if (!isAuthRoute && authInitialized && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthRoute, authInitialized, isAuthenticated, router]);

  if (isAuthRoute) {
    return <>{children}</>;
  }

  if (!authInitialized || !isAuthenticated) {
    return <div className="min-h-screen bg-[#0F1014]" />;
  }

  // Signed in but the profiles row has no name/username yet
  // (e.g. profile creation failed on first login).
  if (needsProfileSetup) {
    return <ProfileSetupScreen />;
  }

  return (
    <>
      <DesktopSidebar />
      <div className="md:pl-56">
        <main className="mx-auto min-h-screen w-full max-w-7xl px-4 pt-3 pb-24 md:px-6 md:py-3.5">
          {children}
        </main>
      </div>
      <BottomNav />
    </>
  );
}
