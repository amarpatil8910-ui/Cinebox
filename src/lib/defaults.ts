import { UserProfile, UserSettings } from "@/types/cinesay";

/** Blank profile used before a real Supabase user signs in. */
export const EMPTY_USER_PROFILE: UserProfile = {
  id: "",
  username: "",
  displayName: "",
  avatarUrl: "",
  bio: "",
  followersCount: 0,
  followingCount: 0,
  favoriteGenres: [],
};

export const DEFAULT_USER_SETTINGS: UserSettings = {
  isPrivate: false,
  storyVisibility: "friends",
  dmPermission: "friends",
  defaultSpoilerProtection: true,
  streamingRegion: "IN",
  notifications: {
    newFollowers: true,
    directChats: true,
    storyReplies: true,
    reviewLikes: false,
  },
  blockedUsers: [],
};

export const PRESET_AVATARS: Array<{ id: string; label: string; url: string }> = [
  {
    id: "director",
    label: "Portrait 1",
    url: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=256&q=80",
  },
  {
    id: "noir",
    label: "Portrait 2",
    url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80",
  },
  {
    id: "projector",
    label: "Portrait 3",
    url: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&q=80",
  },
  {
    id: "arthouse",
    label: "Portrait 4",
    url: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=256&q=80",
  },
  {
    id: "scifi",
    label: "Portrait 5",
    url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80",
  },
  {
    id: "indie",
    label: "Initials",
    url: "",
  },
];

export const GENRE_PREFERENCE_OPTIONS = [
  "Sci-Fi",
  "Thriller",
  "Drama",
  "Bollywood",
  "Anime",
  "Indie",
  "Action",
  "Romance",
  "Horror",
  "Comedy",
  "Mystery",
  "Documentary",
];
