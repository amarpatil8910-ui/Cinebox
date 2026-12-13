import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getMediaHref(item: { id: number; media_type?: "movie" | "tv" }): string {
  return item.media_type === "tv" ? `/movie/${item.id}?type=tv` : `/movie/${item.id}`;
}

export function getUserHref(username: string, currentUsername?: string): string {
  if (currentUsername && username.toLowerCase() === currentUsername.toLowerCase()) {
    return "/profile";
  }
  return `/user/${encodeURIComponent(username)}`;
}

export function getReleaseYear(dateStr?: string | null): string {
  if (!dateStr) return "TBA";
  const year = dateStr.slice(0, 4);
  return /^\d{4}$/.test(year) ? year : "TBA";
}

export function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatRuntime(minutes?: number | null): string {
  if (!minutes || minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Deterministic moody cinema accent palette based on movie id/title
 * used for typographic fallback posters and backdrop hero tinting.
 */
const CINEMA_PALETTES = [
  { primary: "#7C5CFF", secondary: "#1D163D", glow: "rgba(124, 92, 255, 0.36)" },
  { primary: "#F5C518", secondary: "#2A220D", glow: "rgba(245, 197, 24, 0.30)" },
  { primary: "#38BDF8", secondary: "#0F2436", glow: "rgba(56, 189, 248, 0.32)" },
  { primary: "#F43F5E", secondary: "#31121D", glow: "rgba(244, 63, 94, 0.32)" },
  { primary: "#10B981", secondary: "#0E2920", glow: "rgba(16, 185, 129, 0.30)" },
  { primary: "#FB923C", secondary: "#2F1D10", glow: "rgba(251, 146, 60, 0.32)" },
];

export function getMoviePalette(movieId: number) {
  return CINEMA_PALETTES[Math.abs(movieId) % CINEMA_PALETTES.length];
}

export function calculateTasteMatch(
  myGenres: string[],
  friendGenres: string[],
  seedOffset = 0
): number {
  if (!myGenres.length || !friendGenres.length) return 82;
  const setA = new Set(myGenres.map((g) => g.toLowerCase()));
  const overlap = friendGenres.filter((g) => setA.has(g.toLowerCase())).length;
  const base = 68 + Math.round((overlap / Math.max(myGenres.length, 1)) * 28);
  return Math.min(99, Math.max(62, base + seedOffset));
}

export function calculateDynamicTasteMatch(params: {
  myGenres: string[];
  friendGenres: string[];
  myTitleIds: number[];
  friendTitleIds: number[];
  fallbackScore?: number;
}): number {
  const { myGenres, friendGenres, myTitleIds, friendTitleIds, fallbackScore } = params;
  const myTitleSet = new Set(myTitleIds);
  const sharedTitles = friendTitleIds.filter((id) => myTitleSet.has(id)).length;
  const genreScore = calculateTasteMatch(myGenres, friendGenres);
  if (sharedTitles > 0) {
    return Math.min(99, Math.max(fallbackScore ?? 75, genreScore + sharedTitles * 3));
  }
  return fallbackScore ?? genreScore;
}

/**
 * Compresses and center-crops an uploaded avatar image file client-side
 * (max 384x384 JPEG) so it stays crisp and lightweight for localStorage & Supabase Storage.
 */
export async function compressAvatarFile(
  file: File,
  maxSize = 384
): Promise<{ dataUrl: string; blob: Blob }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to decode image"));
      image.src = objectUrl;
    });

    const side = Math.min(img.width, img.height);
    const sx = Math.max(0, Math.floor((img.width - side) / 2));
    const sy = Math.max(0, Math.floor((img.height - side) / 2));
    const targetSize = Math.min(maxSize, side);

    const canvas = document.createElement("canvas");
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");

    ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Blob export failed"))),
        "image/jpeg",
        0.86
      );
    });

    return { dataUrl, blob };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
