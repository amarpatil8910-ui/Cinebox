import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CinesayProvider } from "@/context/CinesayContext";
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

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Cinesay",
  alternateName: ["Cinesay Film Diary", "cinesay.vercel.app"],
  url: "https://cinesay.vercel.app/",
};

export const metadata: Metadata = {
  title: {
    default: "Cinesay — Social Film Diary, Reviews & Watchlist",
    template: "%s | Cinesay",
  },
  applicationName: "Cinesay",
  metadataBase: new URL("https://cinesay.vercel.app"),
  description:
    "Track movies and TV shows you watch, share honest reviews with friends, and organize your personal watchlist on Cinesay.",
  keywords: [
    "Cinesay",
    "movie tracker",
    "film diary",
    "movie reviews",
    "watchlist",
  ],
  openGraph: {
    title: "Cinesay — Social Film Diary & Reviews",
    description:
      "Track movies, share reviews with friends, and build your watchlist.",
    siteName: "Cinesay",
    type: "website",
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "Cinesay Logo",
      },
    ],
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: "/manifest.json",
  icons: {
    icon: [{ url: "/icon.png", type: "image/png" }],
    shortcut: [{ url: "/icon.png" }],
    apple: [{ url: "/apple-touch-icon.png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Cinesay",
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <CinesayProvider>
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
        </CinesayProvider>
      </body>
    </html>
  );
}
