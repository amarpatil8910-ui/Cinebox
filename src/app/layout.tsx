import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CineboxProvider } from "@/context/CineboxContext";
import { AppShell } from "@/components/AppShell";
import { QuickActionSheet } from "@/components/QuickActionSheet";
import { ReviewModal } from "@/components/ReviewModal";
import { StoryCreatorModal } from "@/components/StoryCreatorModal";
import { CreateListModal } from "@/components/CreateListModal";
import { FavoritesModal } from "@/components/FavoritesModal";
import { ShareToChatModal } from "@/components/ShareToChatModal";
import { StoryViewer } from "@/components/StoryViewer";
import { AuthModal } from "@/components/AuthModal";
import { NotificationsDrawer } from "@/components/NotificationsDrawer";
import { ToastStack } from "@/components/ToastStack";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Cinebox — Social Film Diary & Live Cinema Chat",
  description:
    "Track global films, share 24-hour Watching Now stories, and chat with friends over rich movie cards.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/app-icon.png", sizes: "1024x1024", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Cinebox",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F1014",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} dark`}>
      <body className="min-h-screen bg-[#0F1014] text-[#F4F4F5] antialiased selection:bg-[#F5C518]/30 selection:text-[#F4F4F5]">
        <CineboxProvider>
          <ToastStack />
          <AppShell>{children}</AppShell>
          <QuickActionSheet />
          <ReviewModal />
          <StoryCreatorModal />
          <CreateListModal />
          <FavoritesModal />
          <ShareToChatModal />
          <StoryViewer />
          <AuthModal />
          <NotificationsDrawer />
        </CineboxProvider>
      </body>
    </html>
  );
}
