"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityNotification,
  ChatMessage,
  Conversation,
  FollowStatus,
  IncomingFollowRequest,
  MovieList,
  MovieSummary,
  ReviewItem,
  ReviewTags,
  SharedMoviePayload,
  StoryItem,
  StoryStatus,
  ToastMessage,
  UserProfile,
  UserSettings,
} from "@/types/cinebox";
import {
  CURRENT_USER,
  INITIAL_ACTIVITY_NOTIFICATIONS,
  INITIAL_CONVERSATIONS,
  INITIAL_FAVORITES,
  INITIAL_INCOMING_REQUESTS,
  INITIAL_LISTS,
  INITIAL_REVIEWS,
  INITIAL_STORIES,
  INITIAL_USER_SETTINGS,
  INITIAL_WATCHLIST,
  MOCK_FRIENDS,
} from "@/lib/mock-data";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { compressAvatarFile } from "@/lib/utils";

const STORAGE_KEY = "cinebox_state_v1";
const DEMO_MODE_KEY = "cinebox_demo_mode_v1";

interface NewReviewInput {
  movie: MovieSummary;
  rating: number;
  tags?: ReviewTags;
  reviewText: string;
  watchedDate: string;
  isRewatch: boolean;
  hasSpoiler: boolean;
}

interface NewStoryInput {
  movie: MovieSummary;
  status: StoryStatus;
  caption: string;
  emoji: string;
}

interface NewListInput {
  title: string;
  description: string;
  isRanked: boolean;
  movies: MovieSummary[];
}

interface UpdateProfileInput {
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  favoriteGenres: string[];
}

interface CineboxContextValue {
  currentUser: UserProfile;
  settings: UserSettings;
  friends: UserProfile[];
  reviews: ReviewItem[];
  stories: StoryItem[];
  watchlist: MovieSummary[];
  favorites: MovieSummary[];
  lists: MovieList[];
  conversations: Conversation[];
  totalUnreadMessages: number;
  isLiveSupabase: boolean;
  supabaseUserEmail: string | null;
  isDemoMode: boolean;
  authInitialized: boolean;
  enterDemoMode: () => void;
  resetPasswordForEmail: (email: string) => Promise<string | null>;
  toasts: ToastMessage[];
  // Modals & sheets
  isQuickActionOpen: boolean;
  setQuickActionOpen: (open: boolean) => void;
  reviewModalMovie: MovieSummary | null;
  editingReview: ReviewItem | null;
  isReviewModalOpen: boolean;
  openReviewModal: (movie?: MovieSummary | null) => void;
  openEditReviewModal: (review: ReviewItem) => void;
  closeReviewModal: () => void;
  storyModalMovie: MovieSummary | null;
  isStoryModalOpen: boolean;
  openStoryModal: (movie?: MovieSummary | null) => void;
  closeStoryModal: () => void;
  isCreateListOpen: boolean;
  openCreateListModal: () => void;
  closeCreateListModal: () => void;
  isFavoritesModalOpen: boolean;
  openFavoritesModal: () => void;
  closeFavoritesModal: () => void;
  shareModalMovie: MovieSummary | null;
  shareModalReview: ReviewItem | null;
  openShareModal: (movie: MovieSummary, review?: ReviewItem | null) => void;
  closeShareModal: () => void;
  activeStoryIndex: number | null;
  openStoryViewer: (storyId: string) => void;
  closeStoryViewer: () => void;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  isNotificationsOpen: boolean;
  openNotificationsDrawer: () => void;
  closeNotificationsDrawer: () => void;
  activityNotifications: ActivityNotification[];
  unreadNotificationsCount: number;
  // Core Actions
  showToast: (title: string, description?: string, variant?: ToastMessage["variant"]) => void;
  dismissToast: (id: string) => void;
  addReview: (input: NewReviewInput) => Promise<void>;
  updateReview: (reviewId: string, input: NewReviewInput) => Promise<void>;
  deleteReview: (reviewId: string) => Promise<void>;
  toggleLikeReview: (reviewId: string) => void;
  addComment: (reviewId: string, text: string) => void;
  isInWatchlist: (movieId: number) => boolean;
  toggleWatchlist: (movie: MovieSummary) => Promise<void>;
  isFavorite: (movieId: number, mediaType?: "movie" | "tv") => boolean;
  toggleFavorite: (movie: MovieSummary) => Promise<void>;
  reorderFavorites: (movies: MovieSummary[]) => Promise<void>;
  addStory: (input: NewStoryInput) => Promise<void>;
  markStoryViewed: (storyId: string) => void;
  createList: (input: NewListInput) => Promise<void>;
  updateListMovies: (listId: string, movies: MovieSummary[]) => Promise<void>;
  incomingRequests: IncomingFollowRequest[];
  autoAcceptFollowDemo: boolean;
  setAutoAcceptFollowDemo: (enabled: boolean) => void;
  getFollowStatus: (userId: string) => FollowStatus;
  canMessageUser: (userId: string) => boolean;
  toggleFollowFriend: (friendId: string) => void;
  simulateAcceptOutgoingRequest: (friendId: string) => void;
  acceptIncomingRequest: (requestId: string) => Promise<void>;
  declineIncomingRequest: (requestId: string) => Promise<void>;
  sendMessage: (
    friendId: string,
    content: string,
    options?: { isSpoiler?: boolean; sharedMovie?: MovieSummary | SharedMoviePayload | null }
  ) => Promise<void>;
  markConversationRead: (friendId: string) => void;
  updateProfile: (input: UpdateProfileInput) => Promise<void>;
  uploadAvatar: (file: File) => Promise<string>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  unblockUser: (userId: string) => Promise<void>;
  blockUser: (user: { id: string; username: string; displayName: string; avatarUrl: string }) => Promise<void>;
  changePassword: (newPassword: string) => Promise<string | null>;
  deleteAccount: () => Promise<void>;
  signInWithSupabase: (email: string, password: string) => Promise<string | null>;
  signUpWithSupabase: (
    email: string,
    password: string,
    username: string,
    displayName: string
  ) => Promise<string | null>;
  signOutSupabase: () => Promise<void>;
  resetDemoState: () => void;
}

const CineboxContext = createContext<CineboxContextValue | null>(null);

function filterActive24hStories(list: StoryItem[]): StoryItem[] {
  const nowMs = Date.now();
  return list.filter((s) => new Date(s.expiresAt).getTime() > nowMs);
}

export function CineboxProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<UserProfile>(CURRENT_USER);
  const [settings, setSettings] = useState<UserSettings>(INITIAL_USER_SETTINGS);
  const [friends, setFriends] = useState<UserProfile[]>(MOCK_FRIENDS);
  const [incomingRequests, setIncomingRequests] = useState<IncomingFollowRequest[]>(
    INITIAL_INCOMING_REQUESTS
  );
  const [activityNotifications, setActivityNotifications] = useState<ActivityNotification[]>(
    INITIAL_ACTIVITY_NOTIFICATIONS
  );
  const [autoAcceptFollowDemo, setAutoAcceptFollowDemo] = useState(false);
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [stories, setStories] = useState<StoryItem[]>(() => filterActive24hStories(INITIAL_STORIES));
  const [watchlist, setWatchlist] = useState<MovieSummary[]>(INITIAL_WATCHLIST);
  const [favorites, setFavorites] = useState<MovieSummary[]>(INITIAL_FAVORITES);
  const [lists, setLists] = useState<MovieList[]>(INITIAL_LISTS);
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [hydrated, setHydrated] = useState(false);

  const isLiveSupabase = useMemo(() => isSupabaseConfigured(), []);
  const [supabaseUserEmail, setSupabaseUserEmail] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [authInitialized, setAuthInitialized] = useState(false);
  const currentUserRef = useRef(currentUser);
  const friendsRef = useRef(friends);
  useEffect(() => {
    currentUserRef.current = currentUser;
    friendsRef.current = friends;
  }, [currentUser, friends]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isQuickActionOpen, setQuickActionOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewModalMovie, setReviewModalMovie] = useState<MovieSummary | null>(null);
  const [editingReview, setEditingReview] = useState<ReviewItem | null>(null);
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [storyModalMovie, setStoryModalMovie] = useState<MovieSummary | null>(null);
  const [isCreateListOpen, setIsCreateListOpen] = useState(false);
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);
  const [shareModalMovie, setShareModalMovie] = useState<MovieSummary | null>(null);
  const [shareModalReview, setShareModalReview] = useState<ReviewItem | null>(null);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [isAuthModalOpen, setAuthModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const openNotificationsDrawer = useCallback(() => {
    setIsNotificationsOpen(true);
  }, []);

  const closeNotificationsDrawer = useCallback(() => {
    setIsNotificationsOpen(false);
    setActivityNotifications((prev) =>
      prev.some((item) => !item.read)
        ? prev.map((item) => ({ ...item, read: true }))
        : prev
    );
  }, []);

  const showToast = useCallback(
    (title: string, description?: string, variant: ToastMessage["variant"] = "default") => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load fallback state from localStorage once on mount
  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const resolvePortrait = (url: string | undefined, userId: string): string => {
            if (!url || !url.includes("dicebear.com")) return url || "";
            if (userId === CURRENT_USER.id) return CURRENT_USER.avatarUrl;
            const seeded = MOCK_FRIENDS.find((f) => f.id === userId);
            return seeded ? seeded.avatarUrl : "";
          };

          if (parsed.currentUser) {
            setCurrentUser({
              ...parsed.currentUser,
              avatarUrl: resolvePortrait(parsed.currentUser.avatarUrl, parsed.currentUser.id),
            });
          }
          if (parsed.settings) {
            setSettings({ ...INITIAL_USER_SETTINGS, ...parsed.settings });
          }
          if (parsed.friends) {
            const loadedFriends = (parsed.friends as UserProfile[]).map((f) => {
              const status: FollowStatus =
                f.followStatus ?? (f.isFollowing ? "following" : "none");
              return {
                ...f,
                followStatus: status,
                isFollowing: status === "following",
                avatarUrl: resolvePortrait(f.avatarUrl, f.id),
              };
            });
            const loadedIds = new Set(loadedFriends.map((f) => f.id));
            const newSeededFriends = MOCK_FRIENDS.filter((f) => !loadedIds.has(f.id));
            setFriends([...loadedFriends, ...newSeededFriends]);
          }
          if (Array.isArray(parsed.incomingRequests)) {
            setIncomingRequests(
              (parsed.incomingRequests as IncomingFollowRequest[]).map((req) => ({
                ...req,
                user: {
                  ...req.user,
                  avatarUrl: resolvePortrait(req.user.avatarUrl, req.user.id),
                },
              }))
            );
          }
          if (Array.isArray(parsed.activityNotifications)) {
            setActivityNotifications(
              (parsed.activityNotifications as ActivityNotification[]).map((n) => ({
                ...n,
                actor: {
                  ...n.actor,
                  avatarUrl: resolvePortrait(n.actor.avatarUrl, n.actor.id),
                },
              }))
            );
          }
          if (typeof parsed.autoAcceptFollowDemo === "boolean") {
            setAutoAcceptFollowDemo(parsed.autoAcceptFollowDemo);
          }
          if (parsed.reviews) {
            const loadedReviews = (parsed.reviews as ReviewItem[]).map((r) => ({
              ...r,
              user: {
                ...r.user,
                avatarUrl: resolvePortrait(r.user.avatarUrl, r.userId),
              },
              comments: (r.comments || []).map((c) => ({
                ...c,
                userAvatar: resolvePortrait(c.userAvatar, c.userId),
              })),
            }));
            const loadedRevIds = new Set(loadedReviews.map((r) => r.id));
            const newSeededReviews = INITIAL_REVIEWS.filter((r) => !loadedRevIds.has(r.id));
            setReviews([...loadedReviews, ...newSeededReviews]);
          }
          if (parsed.stories) {
            setStories(
              filterActive24hStories(
                (parsed.stories as StoryItem[]).map((s) => ({
                  ...s,
                  user: {
                    ...s.user,
                    avatarUrl: resolvePortrait(s.user.avatarUrl, s.userId),
                  },
                }))
              )
            );
          }
          if (parsed.watchlist) setWatchlist(parsed.watchlist);
          if (parsed.favorites) setFavorites(parsed.favorites);
          if (parsed.lists) setLists(parsed.lists);
          if (parsed.conversations) {
            setConversations(
              (parsed.conversations as Conversation[]).map((c) => ({
                ...c,
                friend: {
                  ...c.friend,
                  avatarUrl: resolvePortrait(c.friend.avatarUrl, c.friend.id),
                },
              }))
            );
          }
        }
      } catch {
        // Ignore corrupted local storage
      }
      try {
        if (localStorage.getItem(DEMO_MODE_KEY) === "true") {
          setIsDemoMode(true);
        }
      } catch {
        // Ignore storage read errors
      }
      if (!isSupabaseConfigured()) {
        setAuthInitialized(true);
      }
      setHydrated(true);
    });
  }, []);

  // Persist local state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          currentUser,
          settings,
          reviews,
          stories,
          watchlist,
          favorites,
          lists,
          conversations,
          friends,
          incomingRequests,
          activityNotifications,
          autoAcceptFollowDemo,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    hydrated,
    currentUser,
    settings,
    reviews,
    stories,
    watchlist,
    favorites,
    lists,
    conversations,
    friends,
    incomingRequests,
    activityNotifications,
    autoAcceptFollowDemo,
  ]);

  // Connect to Supabase if keys exist
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseConfigured()) {
      return;
    }

    let active = true;

    async function syncFromSupabase() {
      if (!supabase) return;
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;

      if (session?.user) {
        setSupabaseUserEmail(session.user.email ?? null);
        const { data: profileRow } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .maybeSingle();

        if (profileRow && active) {
          setCurrentUser((prev) => ({
            ...prev,
            id: profileRow.id,
            username: profileRow.username || prev.username,
            displayName: profileRow.display_name || prev.displayName,
            avatarUrl: profileRow.avatar_url || prev.avatarUrl,
            bio: profileRow.bio ?? prev.bio,
            favoriteGenres: profileRow.favorite_genres?.length
              ? profileRow.favorite_genres
              : prev.favoriteGenres,
          }));
          setSettings((prev) => ({
            ...prev,
            isPrivate:
              typeof profileRow.is_private === "boolean"
                ? profileRow.is_private
                : prev.isPrivate,
            storyVisibility: profileRow.story_visibility || prev.storyVisibility,
            dmPermission: profileRow.dm_permission || prev.dmPermission,
            defaultSpoilerProtection:
              typeof profileRow.default_spoiler_protection === "boolean"
                ? profileRow.default_spoiler_protection
                : prev.defaultSpoilerProtection,
            streamingRegion: profileRow.streaming_region || prev.streamingRegion,
            notifications: profileRow.notification_prefs
              ? { ...prev.notifications, ...profileRow.notification_prefs }
              : prev.notifications,
          }));
          if (Array.isArray(profileRow.favorites)) {
            setFavorites(profileRow.favorites);
          }
        }

        // Real watchlist + custom lists for the signed-in user
        const { data: watchlistRows } = await supabase
          .from("watchlist")
          .select("*")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false });

        if (watchlistRows && active) {
          setWatchlist(
            watchlistRows.map((w) => ({
              id: w.tmdb_movie_id,
              media_type: "movie" as const,
              title: w.movie_title,
              overview: w.movie_overview || "",
              poster_path: w.movie_poster_path,
              backdrop_path: w.movie_backdrop_path,
              release_date: w.movie_release_date || "",
              vote_average: Number(w.movie_vote_average || 0),
              genre_ids: [],
            }))
          );
        }

        const { data: listRows } = await supabase
          .from("custom_lists")
          .select("*")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false });

        if (listRows && active) {
          setLists(
            listRows.map((l) => ({
              id: l.id,
              userId: l.user_id,
              title: l.title,
              description: l.description || "",
              isRanked: Boolean(l.is_ranked),
              movies: Array.isArray(l.movies) ? l.movies : [],
              createdAt: l.created_at,
            }))
          );
        }

        // Existing DM history for the signed-in user
        const { data: messageRows } = await supabase
          .from("messages")
          .select("*")
          .or(`sender_id.eq.${session.user.id},receiver_id.eq.${session.user.id}`)
          .order("created_at", { ascending: true })
          .limit(1000);

        if (messageRows && messageRows.length > 0 && active) {
          const otherIds = Array.from(
            new Set(
              messageRows.map((m) =>
                m.sender_id === session.user.id ? m.receiver_id : m.sender_id
              )
            )
          );
          const { data: friendProfiles } = await supabase
            .from("profiles")
            .select("*")
            .in("id", otherIds);
          const profileById = new Map(
            (friendProfiles ?? []).map((p) => [p.id, p])
          );

          const grouped: Conversation[] = otherIds.map((otherId) => {
            const prof = profileById.get(otherId);
            const friend: UserProfile = prof
              ? {
                  id: prof.id,
                  username: prof.username,
                  displayName: prof.display_name || prof.username,
                  avatarUrl: prof.avatar_url || "",
                  bio: prof.bio || "",
                  followersCount: 0,
                  followingCount: 0,
                  favoriteGenres: prof.favorite_genres || [],
                }
              : ({
                  id: otherId,
                  username: "",
                  displayName: "Unknown",
                  avatarUrl: "",
                  bio: "",
                  followersCount: 0,
                  followingCount: 0,
                  favoriteGenres: [],
                } as UserProfile);
            const msgs: ChatMessage[] = messageRows
              .filter(
                (m) =>
                  (m.sender_id === session.user.id &&
                    m.receiver_id === otherId) ||
                  (m.sender_id === otherId &&
                    m.receiver_id === session.user.id)
              )
              .map((m) => ({
                id: m.id,
                senderId: m.sender_id,
                receiverId: m.receiver_id,
                content: m.content || "",
                isSpoiler: Boolean(m.is_spoiler),
                sharedMovie: m.shared_movie || null,
                createdAt: m.created_at,
              }));
            return {
              id: `conv-${otherId}`,
              friend,
              messages: msgs,
              unreadCount: 0,
              lastActivityAt: msgs[msgs.length - 1]?.createdAt ?? new Date().toISOString(),
            };
          });

          setConversations(grouped);
        }
      }

      // Fetch public community & friend reviews sorted by likes and recency
      const { data: publicReviews } = await supabase
        .from("reviews")
        .select("*, profiles:user_id(id, username, display_name, avatar_url, bio, favorite_genres)")
        .order("likes_count", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(30);

      const mapReviewRow = (
        r: NonNullable<typeof publicReviews>[number]
      ): ReviewItem => {
          const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
          const author: UserProfile = prof
            ? {
                id: prof.id,
                username: prof.username,
                displayName: prof.display_name || prof.username,
                avatarUrl: prof.avatar_url || "",
                bio: prof.bio || "",
                followersCount: 0,
                followingCount: 0,
                favoriteGenres: prof.favorite_genres || [],
              }
            : CURRENT_USER;

          return {
            id: r.id,
            userId: r.user_id,
            user: author,
            movie: {
              id: r.tmdb_movie_id,
              title: r.movie_title,
              overview: "",
              poster_path: r.movie_poster_path,
              backdrop_path: r.movie_backdrop_path,
              release_date: r.movie_release_date || "",
              vote_average: Number(r.movie_vote_average || 0),
              genre_ids: r.movie_genre_ids || [],
            },
            rating: Number(r.rating),
            tags: r.tags || undefined,
            reviewText: r.review_text || "",
            watchedDate: r.watched_date,
            isRewatch: Boolean(r.is_rewatch),
            hasSpoiler: Boolean(r.has_spoiler),
            likesCount: r.likes_count ?? 0,
            isLiked: false,
            comments: [],
            createdAt: r.created_at,
          };
        };

      if (publicReviews && publicReviews.length > 0 && active) {
        const mapped: ReviewItem[] = publicReviews.map(mapReviewRow);

        setReviews((prev) => {
          const existingIds = new Set(mapped.map((m) => m.id));
          return [...mapped, ...prev.filter((p) => !existingIds.has(p.id))];
        });
      }

      // All of the signed-in user's own reviews (profile Diary/Reviews)
      if (session?.user) {
        const { data: ownReviews } = await supabase
          .from("reviews")
          .select("*, profiles:user_id(id, username, display_name, avatar_url, bio, favorite_genres)")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false })
          .limit(200);

        if (ownReviews && ownReviews.length > 0 && active) {
          const ownMapped = ownReviews.map(mapReviewRow);
          setReviews((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            return [
              ...ownMapped,
              ...prev.filter((p) => !existingIds.has(p.id)),
            ];
          });
        }
      }
    }

    syncFromSupabase().finally(() => {
      if (active) setAuthInitialized(true);
    });

    // Real-time subscription for messages and 24-hour stories
    const channel = supabase
      .channel("cinebox-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as {
            id: string;
            sender_id: string;
            receiver_id: string;
            content: string;
            is_spoiler: boolean;
            shared_movie?: SharedMoviePayload | null;
            created_at: string;
          };
          setConversations((prev) =>
            prev.map((conv) => {
              const involvesFriend =
                conv.friend.id === row.sender_id || conv.friend.id === row.receiver_id;
              if (!involvesFriend) return conv;
              if (conv.messages.some((m) => m.id === row.id)) return conv;
              const incoming: ChatMessage = {
                id: row.id,
                senderId: row.sender_id,
                receiverId: row.receiver_id,
                content: row.content,
                isSpoiler: row.is_spoiler,
                sharedMovie: row.shared_movie ?? null,
                createdAt: row.created_at,
              };
              return {
                ...conv,
                messages: [...conv.messages, incoming],
                unreadCount:
                  row.sender_id === conv.friend.id ? conv.unreadCount + 1 : conv.unreadCount,
                lastActivityAt: row.created_at,
              };
            })
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "stories" },
        (payload) => {
          const row = payload.new as {
            id: string;
            user_id: string;
            tmdb_movie_id: number;
            movie_title: string;
            movie_poster_path: string | null;
            movie_backdrop_path: string | null;
            movie_release_date: string | null;
            movie_vote_average: number;
            status: StoryStatus;
            caption: string;
            emoji: string;
            created_at: string;
            expires_at: string;
          };
          setStories((prev) => {
            if (prev.some((s) => s.id === row.id)) return prev;
            const author =
              friendsRef.current.find((f) => f.id === row.user_id) ||
              (row.user_id === currentUserRef.current.id
                ? currentUserRef.current
                : MOCK_FRIENDS[0]);
            const nextStory: StoryItem = {
              id: row.id,
              userId: row.user_id,
              user: author,
              movie: {
                id: row.tmdb_movie_id,
                title: row.movie_title,
                overview: "",
                poster_path: row.movie_poster_path,
                backdrop_path: row.movie_backdrop_path,
                release_date: row.movie_release_date || "",
                vote_average: row.movie_vote_average || 0,
              },
              status: row.status,
              caption: row.caption,
              emoji: row.emoji,
              createdAt: row.created_at,
              expiresAt: row.expires_at,
              viewed: false,
            };
            return [nextStory, ...prev];
          });
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const openReviewModal = useCallback((movie?: MovieSummary | null) => {
    setEditingReview(null);
    setReviewModalMovie(movie ?? null);
    setIsReviewModalOpen(true);
    setQuickActionOpen(false);
  }, []);

  const openEditReviewModal = useCallback((review: ReviewItem) => {
    setEditingReview(review);
    setReviewModalMovie(review.movie);
    setIsReviewModalOpen(true);
    setQuickActionOpen(false);
  }, []);

  const closeReviewModal = useCallback(() => {
    setIsReviewModalOpen(false);
    setReviewModalMovie(null);
    setEditingReview(null);
  }, []);

  const openStoryModal = useCallback((movie?: MovieSummary | null) => {
    setStoryModalMovie(movie ?? null);
    setIsStoryModalOpen(true);
    setQuickActionOpen(false);
  }, []);

  const closeStoryModal = useCallback(() => {
    setIsStoryModalOpen(false);
    setStoryModalMovie(null);
  }, []);

  const openCreateListModal = useCallback(() => {
    setIsCreateListOpen(true);
    setQuickActionOpen(false);
  }, []);

  const closeCreateListModal = useCallback(() => {
    setIsCreateListOpen(false);
  }, []);

  const openFavoritesModal = useCallback(() => {
    setIsFavoritesModalOpen(true);
  }, []);

  const closeFavoritesModal = useCallback(() => {
    setIsFavoritesModalOpen(false);
  }, []);

  const openShareModal = useCallback(
    (movie: MovieSummary, review?: ReviewItem | null) => {
      setShareModalMovie(movie);
      setShareModalReview(review ?? null);
    },
    []
  );

  const closeShareModal = useCallback(() => {
    setShareModalMovie(null);
    setShareModalReview(null);
  }, []);

  const openStoryViewer = useCallback(
    (storyId: string) => {
      const idx = stories.findIndex((s) => s.id === storyId);
      if (idx !== -1) {
        setActiveStoryIndex(idx);
      }
    },
    [stories]
  );

  const closeStoryViewer = useCallback(() => {
    setActiveStoryIndex(null);
  }, []);

  const addReview = useCallback(
    async (input: NewReviewInput) => {
      const newReview: ReviewItem = {
        id: `rev-${Date.now()}`,
        userId: currentUser.id,
        user: currentUser,
        movie: input.movie,
        rating: input.rating,
        tags: input.tags,
        reviewText: input.reviewText.trim(),
        watchedDate: input.watchedDate,
        isRewatch: input.isRewatch,
        hasSpoiler: input.hasSpoiler,
        likesCount: 0,
        isLiked: false,
        comments: [],
        createdAt: new Date().toISOString(),
      };

      setReviews((prev) => [newReview, ...prev]);

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase.from("reviews").insert({
          user_id: currentUser.id,
          tmdb_movie_id: input.movie.id,
          movie_title: input.movie.title,
          movie_poster_path: input.movie.poster_path,
          movie_backdrop_path: input.movie.backdrop_path,
          movie_release_date: input.movie.release_date,
          movie_vote_average: input.movie.vote_average,
          movie_genre_ids: input.movie.genre_ids || [],
          rating: input.rating,
          tags: input.tags || {},
          review_text: input.reviewText.trim(),
          watched_date: input.watchedDate,
          is_rewatch: input.isRewatch,
          has_spoiler: input.hasSpoiler,
        });
      }

      showToast("Logged to Diary", `${input.movie.title} (${input.rating}★)`, "gold");
    },
    [currentUser, showToast, supabaseUserEmail]
  );

  const updateReview = useCallback(
    async (reviewId: string, input: NewReviewInput) => {
      setReviews((prev) =>
        prev.map((rev) =>
          rev.id === reviewId
            ? {
                ...rev,
                movie: input.movie,
                rating: input.rating,
                tags: input.tags,
                reviewText: input.reviewText.trim(),
                watchedDate: input.watchedDate,
                isRewatch: input.isRewatch,
                hasSpoiler: input.hasSpoiler,
              }
            : rev
        )
      );

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase
          .from("reviews")
          .update({
            tmdb_movie_id: input.movie.id,
            movie_title: input.movie.title,
            movie_poster_path: input.movie.poster_path,
            rating: input.rating,
            tags: input.tags || {},
            review_text: input.reviewText.trim(),
            watched_date: input.watchedDate,
            is_rewatch: input.isRewatch,
            has_spoiler: input.hasSpoiler,
          })
          .eq("id", reviewId);
      }

      showToast("Review Updated", `${input.movie.title} (${input.rating}★)`, "gold");
    },
    [showToast, supabaseUserEmail]
  );

  const deleteReview = useCallback(
    async (reviewId: string) => {
      setReviews((prev) => prev.filter((rev) => rev.id !== reviewId));

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase.from("reviews").delete().eq("id", reviewId);
      }

      showToast("Review Deleted", undefined, "default");
    },
    [showToast, supabaseUserEmail]
  );

  const toggleLikeReview = useCallback((reviewId: string) => {
    setReviews((prev) =>
      prev.map((rev) =>
        rev.id === reviewId
          ? {
              ...rev,
              isLiked: !rev.isLiked,
              likesCount: rev.isLiked ? Math.max(0, rev.likesCount - 1) : rev.likesCount + 1,
            }
          : rev
      )
    );
  }, []);

  const addComment = useCallback(
    (reviewId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setReviews((prev) =>
        prev.map((rev) =>
          rev.id === reviewId
            ? {
                ...rev,
                comments: [
                  ...rev.comments,
                  {
                    id: `com-${Date.now()}`,
                    reviewId,
                    userId: currentUser.id,
                    userName: currentUser.displayName,
                    userUsername: currentUser.username,
                    userAvatar: currentUser.avatarUrl,
                    text: trimmed,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : rev
        )
      );
      showToast("Reply posted");
    },
    [currentUser, showToast]
  );

  const isInWatchlist = useCallback(
    (movieId: number) => watchlist.some((m) => m.id === movieId),
    [watchlist]
  );

  const toggleWatchlist = useCallback(
    async (movie: MovieSummary) => {
      const exists = watchlist.some((m) => m.id === movie.id);
      const nextWatchlist = exists
        ? watchlist.filter((m) => m.id !== movie.id)
        : [movie, ...watchlist];

      setWatchlist(nextWatchlist);

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        if (exists) {
          await supabase
            .from("watchlist")
            .delete()
            .eq("user_id", currentUser.id)
            .eq("tmdb_movie_id", movie.id);
        } else {
          await supabase.from("watchlist").insert({
            user_id: currentUser.id,
            tmdb_movie_id: movie.id,
            movie_title: movie.title,
            movie_poster_path: movie.poster_path,
            movie_backdrop_path: movie.backdrop_path,
            movie_release_date: movie.release_date,
            movie_vote_average: movie.vote_average,
            movie_overview: movie.overview || "",
          });
        }
      }

      if (exists) {
        showToast("Removed from Watchlist", movie.title);
      } else {
        showToast("Saved to Watchlist", movie.title, "gold");
      }
    },
    [currentUser.id, showToast, supabaseUserEmail, watchlist]
  );

  const isFavorite = useCallback(
    (movieId: number, mediaType?: "movie" | "tv") =>
      favorites.some(
        (m) =>
          m.id === movieId &&
          (!mediaType || (m.media_type ?? "movie") === mediaType)
      ),
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (movie: MovieSummary) => {
      const targetType = movie.media_type ?? "movie";
      const exists = favorites.some(
        (m) => m.id === movie.id && (m.media_type ?? "movie") === targetType
      );
      const nextFavorites = exists
        ? favorites.filter(
            (m) =>
              !(m.id === movie.id && (m.media_type ?? "movie") === targetType)
          )
        : [movie, ...favorites];

      setFavorites(nextFavorites);

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase
          .from("profiles")
          .update({
            favorites: nextFavorites,
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentUser.id);
      }

      showToast(
        exists ? "Removed from Favorites" : "Added to Favorites",
        movie.title,
        exists ? "default" : "gold"
      );
    },
    [currentUser.id, favorites, showToast, supabaseUserEmail]
  );

  const reorderFavorites = useCallback(
    async (movies: MovieSummary[]) => {
      setFavorites(movies);

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase
          .from("profiles")
          .update({
            favorites: movies,
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentUser.id);
      }

      showToast("Favorites Updated", `${movies.length} favorites`, "gold");
    },
    [currentUser.id, showToast, supabaseUserEmail]
  );

  const addStory = useCallback(
    async (input: NewStoryInput) => {
      const createdAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      const newStory: StoryItem = {
        id: `story-${Date.now()}`,
        userId: currentUser.id,
        user: currentUser,
        movie: input.movie,
        status: input.status,
        caption: input.caption.trim(),
        emoji: input.emoji,
        createdAt,
        expiresAt,
        viewed: false,
      };
      setStories((prev) => [newStory, ...prev]);

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase.from("stories").insert({
          user_id: currentUser.id,
          tmdb_movie_id: input.movie.id,
          movie_title: input.movie.title,
          movie_poster_path: input.movie.poster_path,
          movie_backdrop_path: input.movie.backdrop_path,
          movie_release_date: input.movie.release_date,
          movie_vote_average: input.movie.vote_average,
          status: input.status,
          caption: input.caption.trim(),
          emoji: input.emoji,
          expires_at: expiresAt,
        });
      }

      showToast("Story Live for 24h", `${input.status}: ${input.movie.title}`, "violet");
    },
    [currentUser, showToast, supabaseUserEmail]
  );

  const markStoryViewed = useCallback((storyId: string) => {
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, viewed: true } : s))
    );
  }, []);

  const createList = useCallback(
    async (input: NewListInput) => {
      const newList: MovieList = {
        id: `list-${Date.now()}`,
        userId: currentUser.id,
        title: input.title.trim(),
        description: input.description.trim(),
        isRanked: input.isRanked,
        movies: input.movies,
        createdAt: new Date().toISOString(),
      };
      setLists((prev) => [newList, ...prev]);

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase.from("custom_lists").insert({
          user_id: currentUser.id,
          title: newList.title,
          description: newList.description,
          is_ranked: newList.isRanked,
          movies: newList.movies,
        });
      }

      showToast("List Created", `${newList.title} (${newList.movies.length} films)`, "gold");
    },
    [currentUser.id, showToast, supabaseUserEmail]
  );

  const updateListMovies = useCallback(
    async (listId: string, movies: MovieSummary[]) => {
      setLists((prev) =>
        prev.map((l) => (l.id === listId ? { ...l, movies } : l))
      );

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase.from("custom_lists").update({ movies }).eq("id", listId);
      }
    },
    [supabaseUserEmail]
  );

  const ensureUnlockedConversation = useCallback((acceptedFriend: UserProfile) => {
    setConversations((prev) => {
      const normalizedFriend: UserProfile = {
        ...acceptedFriend,
        followStatus: "following",
        isFollowing: true,
      };
      const exists = prev.some((c) => c.friend.id === acceptedFriend.id);
      if (exists) {
        return prev.map((c) =>
          c.friend.id === acceptedFriend.id ? { ...c, friend: normalizedFriend } : c
        );
      }
      return [
        {
          id: `conv-${acceptedFriend.id}`,
          friend: normalizedFriend,
          messages: [],
          unreadCount: 0,
          lastActivityAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  }, []);

  const getFollowStatus = useCallback(
    (userId: string): FollowStatus => {
      const friend = friends.find((f) => f.id === userId);
      if (!friend) return "none";
      return friend.followStatus ?? (friend.isFollowing ? "following" : "none");
    },
    [friends]
  );

  const canMessageUser = useCallback(
    (userId: string): boolean => getFollowStatus(userId) === "following",
    [getFollowStatus]
  );

  const toggleFollowFriend = useCallback(
    (friendId: string) => {
      const target = friendsRef.current.find((f) => f.id === friendId);
      if (!target) return;

      const currentStatus: FollowStatus =
        target.followStatus ?? (target.isFollowing ? "following" : "none");

      let nextStatus: FollowStatus = "requested";
      if (currentStatus === "none") {
        nextStatus = autoAcceptFollowDemo ? "following" : "requested";
      } else {
        nextStatus = "none";
      }

      const wasAccepted = currentStatus === "following";
      const isNowAccepted = nextStatus === "following";
      const followerDelta = (isNowAccepted ? 1 : 0) - (wasAccepted ? 1 : 0);

      setFriends((prev) =>
        prev.map((f) => {
          if (f.id !== friendId) return f;
          return {
            ...f,
            followStatus: nextStatus,
            isFollowing: isNowAccepted,
            followersCount: Math.max(0, f.followersCount + followerDelta),
          };
        })
      );

      if (followerDelta !== 0) {
        setCurrentUser((prev) => ({
          ...prev,
          followingCount: Math.max(0, prev.followingCount + followerDelta),
        }));
      }

      if (nextStatus === "following") {
        ensureUnlockedConversation({
          ...target,
          followStatus: "following",
          isFollowing: true,
          followersCount: Math.max(0, target.followersCount + followerDelta),
        });
        showToast(
          `Following ${target.displayName}`,
          autoAcceptFollowDemo
            ? "Auto-accepted in Demo Mode — DMs unlocked"
            : `${target.tasteMatch ?? 80}% Taste Match`,
          "violet"
        );
      } else if (nextStatus === "requested") {
        showToast(
          `Follow request sent to ${target.displayName}`,
          "Direct messages unlock once accepted",
          "gold"
        );
      } else if (currentStatus === "requested") {
        showToast(`Follow request canceled`, target.displayName);
      } else {
        showToast(`Unfollowed ${target.displayName}`);
      }

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        if (nextStatus === "none") {
          void supabase
            .from("follows")
            .delete()
            .eq("follower_id", currentUser.id)
            .eq("following_id", friendId);
          void supabase
            .from("friendships")
            .delete()
            .eq("follower_id", currentUser.id)
            .eq("following_id", friendId);
        } else {
          const dbStatus = nextStatus === "following" ? "accepted" : "pending";
          void supabase.from("follows").upsert(
            {
              follower_id: currentUser.id,
              following_id: friendId,
              status: dbStatus,
            },
            { onConflict: "follower_id,following_id" }
          );
          if (dbStatus === "accepted") {
            void supabase
              .from("friendships")
              .upsert({ follower_id: currentUser.id, following_id: friendId });
          }
        }
      }
    },
    [autoAcceptFollowDemo, currentUser.id, ensureUnlockedConversation, showToast, supabaseUserEmail]
  );

  const simulateAcceptOutgoingRequest = useCallback(
    (friendId: string) => {
      const target = friendsRef.current.find((f) => f.id === friendId);
      if (!target) return;
      const currentStatus: FollowStatus =
        target.followStatus ?? (target.isFollowing ? "following" : "none");
      if (currentStatus === "following") return;

      const updatedFriend: UserProfile = {
        ...target,
        followStatus: "following",
        isFollowing: true,
        followersCount: target.followersCount + 1,
      };
      setFriends((prev) =>
        prev.map((f) => (f.id === friendId ? updatedFriend : f))
      );
      setCurrentUser((prev) => ({
        ...prev,
        followingCount: prev.followingCount + 1,
      }));
      ensureUnlockedConversation(updatedFriend);

      showToast(
        `${target.displayName} accepted your follow request`,
        "Direct messaging is now unlocked",
        "gold"
      );

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        void supabase.from("follows").upsert(
          {
            follower_id: currentUser.id,
            following_id: friendId,
            status: "accepted",
          },
          { onConflict: "follower_id,following_id" }
        );
      }
    },
    [currentUser.id, ensureUnlockedConversation, showToast, supabaseUserEmail]
  );

  const acceptIncomingRequest = useCallback(
    async (requestId: string) => {
      const targetReq = incomingRequests.find((r) => r.id === requestId);
      if (!targetReq) return;

      const existingFriend = friendsRef.current.find((f) => f.id === targetReq.user.id);
      const wasFollowing =
        existingFriend?.followStatus === "following" ||
        Boolean(existingFriend?.isFollowing);

      const acceptedProfile: UserProfile = {
        ...(existingFriend ?? targetReq.user),
        followStatus: "following",
        isFollowing: true,
      };

      setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
      setFriends((prev) => {
        const exists = prev.some((f) => f.id === acceptedProfile.id);
        if (exists) {
          return prev.map((f) => (f.id === acceptedProfile.id ? acceptedProfile : f));
        }
        return [acceptedProfile, ...prev];
      });
      setCurrentUser((prev) => ({
        ...prev,
        followersCount: prev.followersCount + 1,
        followingCount: wasFollowing ? prev.followingCount : prev.followingCount + 1,
      }));
      ensureUnlockedConversation(acceptedProfile);

      showToast(
        `Accepted ${targetReq.user.displayName}`,
        "Direct messaging is now unlocked in Social",
        "gold"
      );

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase
          .from("follows")
          .update({ status: "accepted" })
          .eq("follower_id", targetReq.user.id)
          .eq("following_id", currentUser.id);
        await supabase.from("follows").upsert(
          {
            follower_id: currentUser.id,
            following_id: targetReq.user.id,
            status: "accepted",
          },
          { onConflict: "follower_id,following_id" }
        );
      }
    },
    [currentUser.id, ensureUnlockedConversation, incomingRequests, showToast, supabaseUserEmail]
  );

  const declineIncomingRequest = useCallback(
    async (requestId: string) => {
      const targetReq = incomingRequests.find((r) => r.id === requestId);
      if (!targetReq) return;

      setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
      showToast(`Declined follow request`, targetReq.user.displayName);

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase
          .from("follows")
          .delete()
          .eq("follower_id", targetReq.user.id)
          .eq("following_id", currentUser.id);
      }
    },
    [currentUser.id, incomingRequests, showToast, supabaseUserEmail]
  );

  const sendMessage = useCallback(
    async (
      friendId: string,
      content: string,
      options?: { isSpoiler?: boolean; sharedMovie?: MovieSummary | SharedMoviePayload | null }
    ) => {
      if (!canMessageUser(friendId)) {
        showToast(
          "Follow request required",
          "Follow request must be accepted before messaging",
          "default"
        );
        return;
      }
      const trimmed = content.trim();
      const sharedInput = options?.sharedMovie as
        | SharedMoviePayload
        | undefined;
      const moviePayload: SharedMoviePayload | null = sharedInput
        ? {
            id: sharedInput.id,
            media_type: sharedInput.media_type,
            title: sharedInput.title,
            poster_path: sharedInput.poster_path,
            backdrop_path: sharedInput.backdrop_path,
            release_date: sharedInput.release_date,
            vote_average: sharedInput.vote_average,
            reviewId: sharedInput.reviewId,
            movieId: sharedInput.movieId ?? sharedInput.id,
            authorUsername: sharedInput.authorUsername,
            movieTitle: sharedInput.movieTitle ?? sharedInput.title,
            poster: sharedInput.poster ?? sharedInput.poster_path,
            rating: sharedInput.rating,
            snippet: sharedInput.snippet,
          }
        : null;

      if (!trimmed && !moviePayload) return;

      const newMessage: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        senderId: currentUser.id,
        receiverId: friendId,
        content: trimmed || (moviePayload ? `Shared ${moviePayload.title}` : ""),
        isSpoiler: Boolean(options?.isSpoiler),
        sharedMovie: moviePayload,
        createdAt: new Date().toISOString(),
      };

      setConversations((prev) => {
        const exists = prev.some((c) => c.friend.id === friendId);
        if (exists) {
          return prev
            .map((c) =>
              c.friend.id === friendId
                ? {
                    ...c,
                    messages: [...c.messages, newMessage],
                    lastActivityAt: newMessage.createdAt,
                  }
                : c
            )
            .sort(
              (a, b) =>
                new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime()
            );
        }
        const friend = friends.find((f) => f.id === friendId);
        if (!friend) return prev;
        return [
          {
            id: `conv-${friendId}`,
            friend,
            messages: [newMessage],
            unreadCount: 0,
            lastActivityAt: newMessage.createdAt,
          },
          ...prev,
        ];
      });

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase.from("messages").insert({
          sender_id: currentUser.id,
          receiver_id: friendId,
          content: newMessage.content,
          is_spoiler: newMessage.isSpoiler,
          shared_movie: newMessage.sharedMovie,
        });
      }

      if (moviePayload) {
        const target = friends.find((f) => f.id === friendId);
        showToast(
          `Sent to ${target?.displayName || "Friend"}`,
          moviePayload.title,
          "violet"
        );
      }
    },
    [canMessageUser, currentUser.id, friends, showToast, supabaseUserEmail]
  );

  const markConversationRead = useCallback((friendId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.friend.id === friendId ? { ...c, unreadCount: 0 } : c))
    );
  }, []);

  const enterDemoMode = useCallback(() => {
    try {
      localStorage.setItem(DEMO_MODE_KEY, "true");
    } catch {
      // Ignore storage errors
    }
    setIsDemoMode(true);
    setAuthModalOpen(false);
    showToast("Demo Mode active", "Explore Cinebox with sample film logs", "gold");
  }, [showToast]);

  const resetPasswordForEmail = useCallback(
    async (email: string): Promise<string | null> => {
      const trimmed = email.trim();
      if (!trimmed) return "Enter your email address above first.";
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        return "Password reset requires Supabase keys in .env.local. Use Continue in Demo Mode below.";
      }
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
      });
      if (error) return error.message;
      showToast("Reset link sent", `Check ${trimmed} for password instructions`, "gold");
      return null;
    },
    [showToast]
  );

  const signInWithSupabase = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        return "Supabase keys are not configured in .env.local. Click 'Continue in Demo Mode' below.";
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return error.message;
      setSupabaseUserEmail(data.user?.email ?? email);
      showToast("Signed in to Cinebox", email, "gold");
      setAuthModalOpen(false);
      return null;
    },
    [showToast]
  );

  const signUpWithSupabase = useCallback(
    async (
      email: string,
      password: string,
      username: string,
      displayName: string
    ): Promise<string | null> => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        return "Supabase keys are not configured in .env.local. Click 'Continue in Demo Mode' below.";
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username, display_name: displayName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/profile`,
        },
      });
      if (error) return error.message;
      setSupabaseUserEmail(data.user?.email ?? email);
      showToast("Welcome to Cinebox", `Account ready for @${username}`, "gold");
      setAuthModalOpen(false);
      return null;
    },
    [showToast]
  );

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      const cleanUsername = input.username.trim().toLowerCase().replace(/^@/, "");
      const updatedUser: UserProfile = {
        ...currentUser,
        displayName: input.displayName.trim(),
        username: cleanUsername,
        bio: input.bio.trim().slice(0, 150),
        avatarUrl: input.avatarUrl,
        favoriteGenres: input.favoriteGenres,
      };

      setCurrentUser(updatedUser);
      setReviews((prev) =>
        prev.map((r) => ({
          ...r,
          user: r.userId === currentUser.id ? updatedUser : r.user,
          comments: r.comments.map((c) =>
            c.userId === currentUser.id
              ? {
                  ...c,
                  userName: updatedUser.displayName,
                  userUsername: updatedUser.username,
                  userAvatar: updatedUser.avatarUrl,
                }
              : c
          ),
        }))
      );
      setStories((prev) =>
        prev.map((s) => (s.userId === currentUser.id ? { ...s, user: updatedUser } : s))
      );

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase
          .from("profiles")
          .update({
            display_name: updatedUser.displayName,
            username: updatedUser.username,
            bio: updatedUser.bio,
            avatar_url: updatedUser.avatarUrl,
            favorite_genres: updatedUser.favoriteGenres,
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentUser.id);
      }

      showToast("Profile updated!", `@${updatedUser.username}`, "gold");
    },
    [currentUser, showToast, supabaseUserEmail]
  );

  const uploadAvatar = useCallback(
    async (file: File): Promise<string> => {
      let nextUrl = "";
      let uploadBody: Blob | File = file;
      let contentType = file.type || "image/jpeg";
      let ext = file.name.split(".").pop() || "jpg";

      try {
        const compressed = await compressAvatarFile(file, 384);
        nextUrl = compressed.dataUrl;
        uploadBody = compressed.blob;
        contentType = "image/jpeg";
        ext = "jpg";
      } catch {
        nextUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Failed to read file"));
          reader.readAsDataURL(file);
        });
      }

      const applyAvatarEverywhere = (avatarUrl: string) => {
        setCurrentUser((prev) => ({ ...prev, avatarUrl }));
        setReviews((prev) =>
          prev.map((r) => ({
            ...r,
            user: r.userId === currentUser.id ? { ...r.user, avatarUrl } : r.user,
            comments: r.comments.map((c) =>
              c.userId === currentUser.id ? { ...c, userAvatar: avatarUrl } : c
            ),
          }))
        );
        setStories((prev) =>
          prev.map((s) =>
            s.userId === currentUser.id
              ? { ...s, user: { ...s.user, avatarUrl } }
              : s
          )
        );
      };

      // Immediately update local context & localStorage preview
      applyAvatarEverywhere(nextUrl);

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        const filePath = `${currentUser.id}/avatar-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(filePath, uploadBody, { upsert: true, contentType });

        if (!uploadError) {
          const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
          if (data?.publicUrl) {
            applyAvatarEverywhere(data.publicUrl);
            await supabase
              .from("profiles")
              .update({
                avatar_url: data.publicUrl,
                updated_at: new Date().toISOString(),
              })
              .eq("id", currentUser.id);
            showToast("Profile photo updated!", "Saved to Supabase Storage", "gold");
            return data.publicUrl;
          }
        }
      }

      showToast("Profile photo updated!", "Applied across your profile & feed", "gold");
      return nextUrl;
    },
    [currentUser.id, showToast, supabaseUserEmail]
  );

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      let mergedSnapshot: UserSettings | null = null;
      setSettings((prev) => {
        mergedSnapshot = {
          ...prev,
          ...patch,
          notifications: patch.notifications
            ? { ...prev.notifications, ...patch.notifications }
            : prev.notifications,
        };
        return mergedSnapshot;
      });

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail && mergedSnapshot) {
        const next: UserSettings = mergedSnapshot;
        await supabase
          .from("profiles")
          .update({
            is_private: next.isPrivate,
            story_visibility: next.storyVisibility,
            dm_permission: next.dmPermission,
            default_spoiler_protection: next.defaultSpoilerProtection,
            streaming_region: next.streamingRegion,
            notification_prefs: next.notifications,
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentUser.id);
      }
    },
    [currentUser.id, supabaseUserEmail]
  );

  const unblockUser = useCallback(
    async (userId: string) => {
      const target = settings.blockedUsers.find((u) => u.id === userId);
      setSettings((prev) => ({
        ...prev,
        blockedUsers: prev.blockedUsers.filter((u) => u.id !== userId),
      }));

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase
          .from("blocked_users")
          .delete()
          .eq("blocker_id", currentUser.id)
          .eq("blocked_id", userId);
      }

      if (target) {
        showToast(`Unblocked @${target.username}`, "They can interact with you again");
      }
    },
    [currentUser.id, settings.blockedUsers, showToast, supabaseUserEmail]
  );

  const blockUser = useCallback(
    async (user: { id: string; username: string; displayName: string; avatarUrl: string }) => {
      setSettings((prev) => {
        if (prev.blockedUsers.some((u) => u.id === user.id)) return prev;
        return {
          ...prev,
          blockedUsers: [
            { ...user, blockedAt: new Date().toISOString() },
            ...prev.blockedUsers,
          ],
        };
      });

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase.from("blocked_users").upsert({
          blocker_id: currentUser.id,
          blocked_id: user.id,
        });
      }

      showToast(`Blocked @${user.username}`);
    },
    [currentUser.id, showToast, supabaseUserEmail]
  );

  const changePassword = useCallback(
    async (newPassword: string): Promise<string | null> => {
      if (newPassword.length < 8) {
        return "Password must be at least 8 characters.";
      }
      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) return error.message;
      }
      showToast("Password changed", "Your account credentials are updated", "gold");
      return null;
    },
    [showToast, supabaseUserEmail]
  );

  const deleteAccount = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && supabaseUserEmail) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(DEMO_MODE_KEY);
    setIsDemoMode(false);
    setSupabaseUserEmail(null);
    setCurrentUser(CURRENT_USER);
    setSettings(INITIAL_USER_SETTINGS);
    setFriends(MOCK_FRIENDS);
    setIncomingRequests(INITIAL_INCOMING_REQUESTS);
    setActivityNotifications(INITIAL_ACTIVITY_NOTIFICATIONS);
    setAutoAcceptFollowDemo(false);
    setReviews(INITIAL_REVIEWS);
    setStories(filterActive24hStories(INITIAL_STORIES));
    setWatchlist(INITIAL_WATCHLIST);
    setFavorites(INITIAL_FAVORITES);
    setLists(INITIAL_LISTS);
    setConversations(INITIAL_CONVERSATIONS);
    showToast("Account deleted", "Local session cleared and signed out");
  }, [showToast, supabaseUserEmail]);

  const signOutSupabase = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    try {
      localStorage.removeItem(DEMO_MODE_KEY);
    } catch {
      // Ignore storage errors
    }
    setIsDemoMode(false);
    setSupabaseUserEmail(null);
    showToast("Signed out");
  }, [showToast]);

  const resetDemoState = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setCurrentUser(CURRENT_USER);
    setSettings(INITIAL_USER_SETTINGS);
    setFriends(MOCK_FRIENDS);
    setIncomingRequests(INITIAL_INCOMING_REQUESTS);
    setActivityNotifications(INITIAL_ACTIVITY_NOTIFICATIONS);
    setAutoAcceptFollowDemo(false);
    setReviews(INITIAL_REVIEWS);
    setStories(filterActive24hStories(INITIAL_STORIES));
    setWatchlist(INITIAL_WATCHLIST);
    setFavorites(INITIAL_FAVORITES);
    setLists(INITIAL_LISTS);
    setConversations(INITIAL_CONVERSATIONS);
    showToast("Demo data reset", "Restored fresh seeded Cinebox state");
  }, [showToast]);

  const totalUnreadMessages = useMemo(
    () => conversations.reduce((acc, c) => acc + c.unreadCount, 0),
    [conversations]
  );

  const unreadNotificationsCount = useMemo(
    () =>
      incomingRequests.length +
      activityNotifications.filter((n) => !n.read).length,
    [incomingRequests, activityNotifications]
  );

  const value: CineboxContextValue = {
    currentUser,
    settings,
    friends,
    reviews,
    stories,
    watchlist,
    favorites,
    lists,
    conversations,
    totalUnreadMessages,
    isLiveSupabase,
    supabaseUserEmail,
    isDemoMode,
    authInitialized,
    enterDemoMode,
    resetPasswordForEmail,
    toasts,
    isQuickActionOpen,
    setQuickActionOpen,
    reviewModalMovie,
    editingReview,
    isReviewModalOpen,
    openReviewModal,
    openEditReviewModal,
    closeReviewModal,
    storyModalMovie,
    isStoryModalOpen,
    openStoryModal,
    closeStoryModal,
    isCreateListOpen,
    openCreateListModal,
    closeCreateListModal,
    isFavoritesModalOpen,
    openFavoritesModal,
    closeFavoritesModal,
    shareModalMovie,
    shareModalReview,
    openShareModal,
    closeShareModal,
    activeStoryIndex,
    openStoryViewer,
    closeStoryViewer,
    isAuthModalOpen,
    setAuthModalOpen,
    isNotificationsOpen,
    openNotificationsDrawer,
    closeNotificationsDrawer,
    activityNotifications,
    unreadNotificationsCount,
    showToast,
    dismissToast,
    addReview,
    updateReview,
    deleteReview,
    toggleLikeReview,
    addComment,
    isInWatchlist,
    toggleWatchlist,
    isFavorite,
    toggleFavorite,
    reorderFavorites,
    addStory,
    markStoryViewed,
    createList,
    updateListMovies,
    incomingRequests,
    autoAcceptFollowDemo,
    setAutoAcceptFollowDemo,
    getFollowStatus,
    canMessageUser,
    toggleFollowFriend,
    simulateAcceptOutgoingRequest,
    acceptIncomingRequest,
    declineIncomingRequest,
    sendMessage,
    markConversationRead,
    updateProfile,
    uploadAvatar,
    updateSettings,
    unblockUser,
    blockUser,
    changePassword,
    deleteAccount,
    signInWithSupabase,
    signUpWithSupabase,
    signOutSupabase,
    resetDemoState,
  };

  return <CineboxContext.Provider value={value}>{children}</CineboxContext.Provider>;
}

export function useCinebox() {
  const ctx = useContext(CineboxContext);
  if (!ctx) throw new Error("useCinebox must be used within CineboxProvider");
  return ctx;
}
