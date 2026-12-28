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
  CommentItem,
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
} from "@/types/cinesay";
import {
  DEFAULT_USER_SETTINGS,
  EMPTY_USER_PROFILE,
} from "@/lib/defaults";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";
import { compressAvatarFile } from "@/lib/utils";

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

interface CinesayContextValue {
  currentUser: UserProfile;
  settings: UserSettings;
  friends: UserProfile[];
  followers: UserProfile[];
  reviews: ReviewItem[];
  stories: StoryItem[];
  watchlist: MovieSummary[];
  favorites: MovieSummary[];
  lists: MovieList[];
  conversations: Conversation[];
  totalUnreadMessages: number;
  isLiveSupabase: boolean;
  supabaseUserEmail: string | null;
  authInitialized: boolean;
  needsProfileSetup: boolean;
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
  isCommentsDrawerOpen: boolean;
  commentDrawerReviewId: string | null;
  openCommentsDrawer: (reviewId: string) => void;
  closeCommentsDrawer: () => void;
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
  toggleLikeReview: (reviewId: string) => Promise<void>;
  addComment: (reviewId: string, text: string) => Promise<void>;
  fetchComments: (reviewId: string) => Promise<CommentItem[]>;
  isInWatchlist: (movieId: number) => boolean;
  toggleWatchlist: (movie: MovieSummary) => Promise<void>;
  isFavorite: (movieId: number, mediaType?: "movie" | "tv") => boolean;
  toggleFavorite: (movie: MovieSummary) => Promise<void>;
  reorderFavorites: (movies: MovieSummary[]) => Promise<void>;
  addStory: (input: NewStoryInput) => Promise<void>;
  markStoryViewed: (storyId: string) => void;
  createList: (input: NewListInput) => Promise<void>;
  updateListMovies: (listId: string, movies: MovieSummary[]) => Promise<void>;
  updateListTitle: (listId: string, title: string) => Promise<void>;
  incomingRequests: IncomingFollowRequest[];
  getFollowStatus: (userId: string) => FollowStatus;
  canMessageUser: (userId: string) => boolean;
  toggleFollowFriend: (friendId: string) => Promise<void>;
  searchUsers: (query: string) => Promise<UserProfile[]>;
  acceptIncomingRequest: (requestId: string) => Promise<void>;
  declineIncomingRequest: (requestId: string) => Promise<void>;
  sendMessage: (
    friendId: string,
    content: string,
    options?: { isSpoiler?: boolean; sharedMovie?: MovieSummary | SharedMoviePayload | null }
  ) => Promise<void>;
  markConversationRead: (friendId: string) => void;
  updateProfile: (input: UpdateProfileInput) => Promise<void>;
  completeProfileSetup: (input: {
    displayName: string;
    username: string;
    bio: string;
  }) => Promise<string | null>;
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
}

const CinesayContext = createContext<CinesayContextValue | null>(null);

export function CinesayProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<UserProfile>(EMPTY_USER_PROFILE);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [friends, setFriends] = useState<UserProfile[]>([]);
  const [followers, setFollowers] = useState<UserProfile[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<IncomingFollowRequest[]>(
    []
  );
  const [activityNotifications, setActivityNotifications] = useState<ActivityNotification[]>(
    []
  );
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [stories, setStories] = useState<StoryItem[]>([]);
  const [watchlist, setWatchlist] = useState<MovieSummary[]>([]);
  const [favorites, setFavorites] = useState<MovieSummary[]>([]);
  const [lists, setLists] = useState<MovieList[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const isLiveSupabase = useMemo(() => isSupabaseConfigured(), []);
  const [supabaseUserEmail, setSupabaseUserEmail] = useState<string | null>(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const currentUserRef = useRef(currentUser);
  const friendsRef = useRef(friends);
  const reviewsRef = useRef(reviews);
  useEffect(() => {
    currentUserRef.current = currentUser;
    friendsRef.current = friends;
    reviewsRef.current = reviews;
  }, [currentUser, friends, reviews]);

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
  const [isCommentsDrawerOpen, setIsCommentsDrawerOpen] = useState(false);
  const [commentDrawerReviewId, setCommentDrawerReviewId] = useState<string | null>(null);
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
    // Persist read state so badges stay cleared across devices/reloads.
    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseConfigured() && currentUserRef.current.id) {
      void supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", currentUserRef.current.id)
        .eq("is_read", false);
    }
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

  // No local/offline fallback: Supabase is the source of truth.
  // When it is not configured, mark auth initialized so the shell
  // redirects to /login (which surfaces a configuration error).
  useEffect(() => {
    queueMicrotask(() => {
      if (!isSupabaseConfigured()) {
        setAuthInitialized(true);
      }
    });
  }, []);

  // Connect to Supabase if keys exist
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseConfigured()) {
      return;
    }

    let active = true;

    // Reads every like row for the given reviews and returns, per review id,
    // the true like count and whether the current user liked it.
    async function fetchReviewLikesMap(
      reviewIds: string[]
    ): Promise<Map<string, { count: number; liked: boolean }>> {
      const map = new Map<string, { count: number; liked: boolean }>();
      if (!reviewIds || reviewIds.length === 0) return map;
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return map;
      const meId = currentUserRef.current.id;
      const { data, error } = await supabase
        .from("review_likes")
        .select("review_id, user_id")
        .in("review_id", reviewIds);
      if (error || !data) {
        console.error(
          "[review_likes] SELECT failed:",
          error?.message,
          error?.details,
          error?.code
        );
        return map;
      }
      for (const row of data) {
        const entry = map.get(row.review_id) ?? { count: 0, liked: false };
        entry.count += 1;
        if (meId && row.user_id === meId) entry.liked = true;
        map.set(row.review_id, entry);
      }
      return map;
    }

    // Applies a likes map to the existing reviews without touching their
    // content/comments or removing any of them. Only like fields change.
    function applyReviewLikesMap(
      map: Map<string, { count: number; liked: boolean }>
    ) {
      if (map.size === 0) return;
      setReviews((prev) =>
        prev.map((rev) => {
          const entry = map.get(rev.id);
          if (!entry) return rev;
          if (rev.likesCount === entry.count && rev.isLiked === entry.liked)
            return rev;
          return { ...rev, likesCount: entry.count, isLiked: entry.liked };
        })
      );
    }

    // Bulk hydration: refresh isLiked/likesCount for the given reviews (or
    // all currently loaded) straight from review_likes. Never removes reviews.
    function hydrateReviewLikesInState(reviewIds?: string[]) {
      const ids = reviewIds ?? reviewsRef.current.map((r) => r.id);
      if (ids.length === 0) return;
      void fetchReviewLikesMap(ids).then(applyReviewLikesMap);
    }

    // Fetches one review with its author profile and hydrated like state.
    async function fetchReviewItem(reviewId: string): Promise<ReviewItem | null> {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return null;
      const { data } = await supabase
        .from("reviews")
        .select(
          "*, profiles:user_id(id, username, display_name, avatar_url, bio, favorite_genres)"
        )
        .eq("id", reviewId)
        .maybeSingle();
      if (!data) return null;
      const prof = Array.isArray(data.profiles)
        ? data.profiles[0]
        : data.profiles;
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
        : {
            id: data.user_id,
            username: "user",
            displayName: "Cinesay member",
            avatarUrl: "",
            bio: "",
            followersCount: 0,
            followingCount: 0,
            favoriteGenres: [],
          };
      const base: ReviewItem = {
        id: data.id,
        userId: data.user_id,
        user: author,
        movie: {
          id: data.tmdb_movie_id,
          title: data.movie_title,
          overview: "",
          poster_path: data.movie_poster_path,
          backdrop_path: data.movie_backdrop_path,
          release_date: data.movie_release_date || "",
          vote_average: Number(data.movie_vote_average || 0),
          genre_ids: data.movie_genre_ids || [],
        },
        rating: Number(data.rating),
        tags: data.tags || undefined,
        reviewText: data.review_text || "",
        watchedDate: data.watched_date,
        isRewatch: Boolean(data.is_rewatch),
        hasSpoiler: Boolean(data.has_spoiler),
        likesCount: data.likes_count ?? 0,
        isLiked: false,
        comments: [],
        createdAt: data.created_at,
      };
      const likesMap = await fetchReviewLikesMap([reviewId]);
      const entry = likesMap.get(reviewId);
      return entry ? { ...base, likesCount: entry.count, isLiked: entry.liked } : base;
    }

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

        // Profile auto-sync safety net: on login/signup (email or OAuth),
        // create the profiles row if missing, or fill any incomplete
        // fields (username/full_name/avatar) so the account is searchable.
        let resolvedProfile = profileRow;
        if (active) {
          const meta = session.user.user_metadata ?? {};
          const emailHandle = (session.user.email?.split("@")[0] || "user")
            .replace(/[^a-zA-Z0-9_]/g, "_")
            .toLowerCase();
          const initialUsername =
            (typeof meta.username === "string" && meta.username) || emailHandle;
          const initialDisplayName =
            meta.full_name || meta.name || meta.display_name || emailHandle;
          const initialAvatar =
            typeof meta.avatar_url === "string" ? meta.avatar_url : "";
          const hasName = Boolean(
            resolvedProfile?.display_name?.trim() ||
              resolvedProfile?.full_name?.trim()
          );
          const needsFill =
            !resolvedProfile ||
            !resolvedProfile.username?.trim() ||
            !hasName ||
            !resolvedProfile.avatar_url;

          if (needsFill) {
            const fillPayload: Record<string, unknown> = {
              id: session.user.id,
            };
            if (!resolvedProfile?.username?.trim())
              fillPayload.username = initialUsername;
            if (!hasName) {
              fillPayload.display_name = initialDisplayName;
              fillPayload.full_name = initialDisplayName;
            }
            if (!resolvedProfile?.avatar_url && initialAvatar)
              fillPayload.avatar_url = initialAvatar;

            let { data: upserted } = await supabase
              .from("profiles")
              .upsert(fillPayload, { onConflict: "id" })
              .select("*")
              .maybeSingle();
            if (!upserted) {
              // Retry without full_name (pre-migration databases).
              delete fillPayload.full_name;
              const retry = await supabase
                .from("profiles")
                .upsert(fillPayload, { onConflict: "id" })
                .select("*")
                .maybeSingle();
              upserted = retry.data;
            }
            if (upserted) {
              resolvedProfile = upserted;
            } else if (!resolvedProfile && active) {
              // Profile row could not be created (e.g. username taken):
              // force the "Set up your profile" screen after login.
              setNeedsProfileSetup(true);
              setCurrentUser({
                id: session.user.id,
                username: initialUsername,
                displayName: initialDisplayName,
                avatarUrl: initialAvatar,
                bio: "",
                followersCount: 0,
                followingCount: 0,
                favoriteGenres: [],
              });
            }
          }
        }

        if (resolvedProfile && active) {
          const profileFullName =
            resolvedProfile.full_name || resolvedProfile.display_name || "";
          setNeedsProfileSetup(
            !resolvedProfile.username?.trim() || !profileFullName.trim()
          );
          setCurrentUser((prev) => ({
            ...prev,
            id: resolvedProfile.id,
            username: resolvedProfile.username || prev.username,
            displayName: resolvedProfile.display_name || prev.displayName,
            avatarUrl: resolvedProfile.avatar_url || prev.avatarUrl,
            bio: resolvedProfile.bio ?? prev.bio,
            favoriteGenres: resolvedProfile.favorite_genres?.length
              ? resolvedProfile.favorite_genres
              : prev.favoriteGenres,
          }));
          setSettings((prev) => ({
            ...prev,
            isPrivate:
              typeof resolvedProfile.is_private === "boolean"
                ? resolvedProfile.is_private
                : prev.isPrivate,
            storyVisibility: resolvedProfile.story_visibility || prev.storyVisibility,
            dmPermission: resolvedProfile.dm_permission || prev.dmPermission,
            defaultSpoilerProtection:
              typeof resolvedProfile.default_spoiler_protection === "boolean"
                ? resolvedProfile.default_spoiler_protection
                : prev.defaultSpoilerProtection,
            streamingRegion: resolvedProfile.streaming_region || prev.streamingRegion,
            notifications: resolvedProfile.notification_prefs
              ? { ...prev.notifications, ...resolvedProfile.notification_prefs }
              : prev.notifications,
          }));
          if (Array.isArray(resolvedProfile.favorites)) {
            setFavorites(resolvedProfile.favorites);
          }
        }

        // People discovery + follow graph: real registered profiles
        // (excluding self), with follow statuses, incoming requests and
        // follower/following counts hydrated from the follows table.
        const { data: allProfiles } = await supabase
          .from("profiles")
          .select("*")
          .neq("id", session.user.id)
          .limit(100);

        const { data: myFollows } = await supabase
          .from("follows")
          .select("*")
          .or(
            `follower_id.eq.${session.user.id},following_id.eq.${session.user.id}`
          )
          .limit(1000);

        const { data: acceptedFollows } = await supabase
          .from("follows")
          .select("follower_id, following_id")
          .eq("status", "accepted")
          .limit(1000);

        if (active) {
          const followersCountById = new Map<string, number>();
          const followingCountById = new Map<string, number>();
          for (const f of acceptedFollows ?? []) {
            followersCountById.set(
              f.following_id,
              (followersCountById.get(f.following_id) ?? 0) + 1
            );
            followingCountById.set(
              f.follower_id,
              (followingCountById.get(f.follower_id) ?? 0) + 1
            );
          }

          const outgoingStatus = new Map<string, FollowStatus>();
          for (const f of myFollows ?? []) {
            if (f.follower_id === session.user.id) {
              outgoingStatus.set(
                f.following_id,
                f.status === "accepted" ? "following" : "requested"
              );
            }
          }

          const toUserProfile = (
            p: NonNullable<typeof allProfiles>[number]
          ): UserProfile => {
            const status = outgoingStatus.get(p.id) ?? "none";
            return {
              id: p.id,
              username: p.username,
              displayName: p.display_name || p.full_name || p.username,
              avatarUrl: p.avatar_url || "",
              bio: p.bio || "",
              followersCount: followersCountById.get(p.id) ?? 0,
              followingCount: followingCountById.get(p.id) ?? 0,
              favoriteGenres: p.favorite_genres || [],
              followStatus: status,
              isFollowing: status === "following",
            };
          };

          const profileById = new Map(
            (allProfiles ?? []).map((p) => [p.id, p])
          );
          setIncomingRequests(
            (myFollows ?? [])
              .filter(
                (f) =>
                  f.following_id === session.user.id && f.status === "pending"
              )
              .flatMap((f) => {
                const prof = profileById.get(f.follower_id);
                return prof
                  ? [
                      {
                        id: f.id,
                        user: toUserProfile(prof),
                        createdAt: f.created_at,
                      },
                    ]
                  : [];
              })
          );

          setFollowers(
            (myFollows ?? [])
              .filter(
                (f) =>
                  f.following_id === session.user.id && f.status === "accepted"
              )
              .flatMap((f) => {
                const prof = profileById.get(f.follower_id);
                return prof ? [toUserProfile(prof)] : [];
              })
          );

          if (allProfiles) {
            setFriends(allProfiles.map(toUserProfile));
          }

          setCurrentUser((prev) => ({
            ...prev,
            followersCount:
              followersCountById.get(session.user.id) ?? prev.followersCount,
            followingCount:
              followingCountById.get(session.user.id) ?? prev.followingCount,
          }));

          // Live notifications (follow requests/accepts) for this user
          const { data: notificationRows } = await supabase
            .from("notifications")
            .select("*")
            .eq("user_id", session.user.id)
            .order("created_at", { ascending: false })
            .limit(50);

          if (active && notificationRows) {
            const actorProfiles = new Map(profileById);
            const missingActorIds = Array.from(
              new Set(
                notificationRows
                  .map((n) => n.actor_id as string | null)
                  .filter((id): id is string => Boolean(id))
              )
            ).filter((id) => !actorProfiles.has(id));
            if (missingActorIds.length > 0) {
              const { data: extraActors } = await supabase
                .from("profiles")
                .select("*")
                .in("id", missingActorIds);
              for (const p of extraActors ?? []) actorProfiles.set(p.id, p);
            }

            setActivityNotifications(
              notificationRows.flatMap((n) => {
                if (
                  n.type !== "follow_request" &&
                  n.type !== "follow_accepted"
                ) {
                  return [];
                }
                const actorRow = n.actor_id
                  ? actorProfiles.get(n.actor_id)
                  : undefined;
                if (!actorRow) return [];
                return [
                  {
                    id: n.id as string,
                    type: n.type as "follow_request" | "follow_accepted",
                    actor: toUserProfile(actorRow),
                    createdAt: n.created_at as string,
                    read: Boolean(n.is_read),
                  },
                ];
              })
            );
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

      // Fetch the most recent public community reviews (all users),
      // joined with each author's profile (name, @username, avatar).
      const { data: publicReviews } = await supabase
        .from("reviews")
        .select("*, profiles:user_id(id, username, display_name, avatar_url, bio, favorite_genres)")
        .order("created_at", { ascending: false })
        .limit(50);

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
            : {
                // Profile join missing: never attribute a review to the
                // signed-in user — fall back to a neutral author.
                id: r.user_id,
                username: "user",
                displayName: "Cinesay member",
                avatarUrl: "",
                bio: "",
                followersCount: 0,
                followingCount: 0,
                favoriteGenres: [],
              };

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

        // Purely additive: never replace existing (possibly optimistic) review
        // objects. Only genuinely new reviews are prepended. This prevents a
        // refetch from wiping local likes/comments that were just persisted.
        setReviews((prev) => {
          const prevIds = new Set(prev.map((p) => p.id));
          const newItems = mapped.filter((m) => !prevIds.has(m.id));
          return [...newItems, ...prev];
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
            const prevIds = new Set(prev.map((p) => p.id));
            const newItems = ownMapped.filter((m) => !prevIds.has(m.id));
            return [...newItems, ...prev];
          });
        }

        // Fetch reviews from followed/accepted friends so they appear in
        // the Activity (Friends tab) and Home Reviews feeds.
        const { data: myFollowsForReviews } = await supabase
          .from("follows")
          .select("follower_id, following_id, status")
          .eq("follower_id", session.user.id)
          .eq("status", "accepted");

        const followedFriendIds =
          (myFollowsForReviews ?? []).map((f) => f.following_id);

        if (followedFriendIds.length > 0) {
          const { data: friendReviews, error: friendReviewsError } =
            await supabase
              .from("reviews")
              .select(
                "*, profiles:user_id(id, username, display_name, avatar_url, bio, favorite_genres)"
              )
              .in("user_id", followedFriendIds)
              .order("created_at", { ascending: false })
              .limit(200);

          if (friendReviewsError) {
            console.error(
              "Error fetching friend reviews:",
              friendReviewsError.message
            );
          }

          if (friendReviews && friendReviews.length > 0 && active) {
            const friendMapped = friendReviews.map(mapReviewRow);
            setReviews((prev) => {
              const prevIds = new Set(prev.map((p) => p.id));
              const newItems = friendMapped.filter((m) => !prevIds.has(m.id));
              return [...newItems, ...prev];
            });
          }

          // Hydrate accurate isLiked / like counts from review_likes for every
          // loaded review (fixes "saved but shows unliked after refresh").
          if (active) hydrateReviewLikesInState();
        }
      }
    }

    syncFromSupabase().finally(() => {
      if (active) setAuthInitialized(true);
    });

    // Re-sync profile/data whenever a fresh sign-in happens in this tab
    // (email/password or post-OAuth sessions) without a full reload.
    const {
      data: { subscription: authSubscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        setAuthInitialized(false);
        void syncFromSupabase().finally(() => {
          if (active) setAuthInitialized(true);
        });
      }
    });

    // Real-time subscription for messages and 24-hour stories
    const channel = supabase
      .channel("cinesay-realtime")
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
                : {
                    id: row.user_id,
                    username: "",
                    displayName: "Unknown",
                    avatarUrl: "",
                    bio: "",
                    followersCount: 0,
                    followingCount: 0,
                    favoriteGenres: [],
                  });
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
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "reviews" },
        async (payload) => {
          const row = payload.new as { id?: string };
          if (!row?.id) return;
          const { data: rowData } = await supabase
            .from("reviews")
            .select("id")
            .eq("id", row.id)
            .maybeSingle();
          if (!rowData) return;

          const review = await fetchReviewItem(row.id);
          if (!review) return;
          setReviews((prev) => {
            if (prev.some((r) => r.id === review.id)) {
              return prev.map((r) =>
                r.id === review.id
                  ? { ...r, likesCount: review.likesCount, isLiked: review.isLiked }
                  : r
              );
            }
            return [review, ...prev];
          });
        }
      )
      // Live follow-graph + notification updates: re-sync social state
      // whenever follows/notifications change for any visible row.
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "follows" },
        () => {
          void syncFromSupabase();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => {
          void syncFromSupabase();
        }
      )
      .subscribe();

    return () => {
      active = false;
      authSubscription.unsubscribe();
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

  const openCommentsDrawer = useCallback((reviewId: string) => {
    setCommentDrawerReviewId(reviewId);
    setIsCommentsDrawerOpen(true);
  }, []);

  const closeCommentsDrawer = useCallback(() => {
    setIsCommentsDrawerOpen(false);
    setCommentDrawerReviewId(null);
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
      let actorId = currentUser.id;
      if (!actorId && supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        actorId = user?.id ?? "";
      }
      if (!actorId || !supabase) {
        setReviews((prev) => prev.filter((r) => r.id !== newReview.id));
        showToast(
          "Couldn't save review",
          "Your session is not ready. Please log in again.",
          "default"
        );
        return;
      }

      const { data: inserted, error } = await supabase
          .from("reviews")
          .insert({
            user_id: actorId,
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
          })
          .select("*")
          .single();

        if (error || !inserted) {
          console.error(
            "[reviews] INSERT failed:",
            { userId: actorId, tmdbMovieId: input.movie.id },
            error?.message,
            error?.details,
            error?.code
          );
          setReviews((prev) => prev.filter((r) => r.id !== newReview.id));
          showToast(
            "Couldn't save review",
            error?.message ?? "Supabase insert failed.",
            "default"
          );
          return;
        }

        // Swap the optimistic temp ID for the real row ID, but first re-fetch the
        // authoritative row (profile + hydrated likes) and upsert it, removing
        // both the optimistic temp entry and any realtime duplicate so the
        // logged review never disappears or shows twice.
        const realId = inserted.id as string;
        const { data: authRow } = await supabase
          .from("reviews")
          .select(
            "*, profiles:user_id(id, username, display_name, avatar_url, bio, favorite_genres)"
          )
          .eq("id", realId)
          .maybeSingle();
        const { data: authLikeRows } = await supabase
          .from("review_likes")
          .select("user_id")
          .eq("review_id", realId);
        const authCount = authLikeRows?.length ?? 0;
        const authLiked = !!authLikeRows?.some((r) => r.user_id === actorId);
        let authoritative: ReviewItem | null = null;
        if (authRow) {
          const prof = Array.isArray(authRow.profiles)
            ? authRow.profiles[0]
            : authRow.profiles;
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
            : {
                id: authRow.user_id,
                username: "user",
                displayName: "Cinesay member",
                avatarUrl: "",
                bio: "",
                followersCount: 0,
                followingCount: 0,
                favoriteGenres: [],
              };
          authoritative = {
            id: authRow.id,
            userId: authRow.user_id,
            user: author,
            movie: {
              id: authRow.tmdb_movie_id,
              title: authRow.movie_title,
              overview: "",
              poster_path: authRow.movie_poster_path,
              backdrop_path: authRow.movie_backdrop_path,
              release_date: authRow.movie_release_date || "",
              vote_average: Number(authRow.movie_vote_average || 0),
              genre_ids: authRow.movie_genre_ids || [],
            },
            rating: Number(authRow.rating),
            tags: authRow.tags || undefined,
            reviewText: authRow.review_text || "",
            watchedDate: authRow.watched_date,
            isRewatch: Boolean(authRow.is_rewatch),
            hasSpoiler: Boolean(authRow.has_spoiler),
            likesCount: authCount,
            isLiked: authLiked,
            comments: [],
            createdAt: authRow.created_at,
          };
        }
        setReviews((prev) => {
          const filtered = prev.filter(
            (r) => r.id !== newReview.id && r.id !== realId
          );
          if (authoritative) return [authoritative, ...filtered];
          // Fallback: rename the optimistic entry and dedupe.
          const renamed = prev.map((r) =>
            r.id === newReview.id ? { ...r, id: realId } : r
          );
          const seen = new Set<string>();
          return renamed.filter((r) => {
            if (seen.has(r.id)) return false;
            seen.add(r.id);
            return true;
          });
        });

      showToast("Logged to Diary", `${input.movie.title} (${input.rating}★)`, "gold");
    },
    [currentUser, showToast]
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
        const { error } = await supabase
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
        if (error) {
          const prevReview = reviewsRef.current.find((r) => r.id === reviewId);
          if (prevReview) {
            setReviews((prev) =>
              prev.map((rev) => (rev.id === reviewId ? prevReview : rev))
            );
          }
          showToast("Couldn't update review", error.message, "default");
          return;
        }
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
        const { error } = await supabase
          .from("reviews")
          .delete()
          .eq("id", reviewId);
        if (error) {
          const prevIndex = reviewsRef.current.findIndex(
            (r) => r.id === reviewId
          );
          const prevReview = reviewsRef.current[prevIndex];
          if (prevReview) {
            setReviews((prev) => {
              const restored = [...prev];
              restored.splice(Math.min(prevIndex, restored.length), 0, prevReview);
              return restored;
            });
          }
          showToast("Couldn't delete review", error.message, "default");
          return;
        }
      }

      showToast("Review Deleted", undefined, "default");
    },
    [showToast, supabaseUserEmail]
  );

  const toggleLikeReview = useCallback(
    async (reviewId: string) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        showToast("Couldn't like review", "Supabase not configured.", "default");
        return;
      }

      const prevReview = reviewsRef.current.find((r) => r.id === reviewId);
      if (!prevReview) return;

      const wasLiked = prevReview.isLiked;

      // Optimistic update
      setReviews((prev) =>
        prev.map((rev) =>
          rev.id === reviewId
            ? {
                ...rev,
                isLiked: !wasLiked,
                likesCount: wasLiked
                  ? Math.max(0, rev.likesCount - 1)
                  : rev.likesCount + 1,
              }
            : rev
        )
      );

      if (!wasLiked) {
        const { data, error } = await supabase
          .from("review_likes")
          .insert({ review_id: reviewId, user_id: currentUser.id })
          .select();
        if (error && error.code !== "23505") {
          console.error(
            "[review_likes] INSERT failed:",
            { reviewId, userId: currentUser.id },
            error?.message,
            error?.details,
            error?.code
          );
          // Revert on failure
          setReviews((prev) =>
            prev.map((rev) =>
              rev.id === reviewId
                ? { ...rev, isLiked: false, likesCount: Math.max(0, rev.likesCount - 1) }
                : rev
            )
          );
          showToast("Couldn't like review", error?.message ?? "Unknown error", "default");
          return;
        }
        if (error && error.code === "23505") {
          // Duplicate key: the like row already exists (stale UI or another
          // tab). Treat as liked and resync from the authoritative row.
          console.warn("[review_likes] duplicate like detected, resyncing:", {
            reviewId,
            userId: currentUser.id,
          });
        } else if (!data || data.length === 0) {
          console.error("[review_likes] INSERT returned no rows:", { reviewId, userId: currentUser.id });
        }
      } else {
        const { error } = await supabase
          .from("review_likes")
          .delete()
          .eq("review_id", reviewId)
          .eq("user_id", currentUser.id);
        if (error) {
          console.error(
            "[review_likes] DELETE failed:",
            { reviewId, userId: currentUser.id },
            error?.message,
            error?.details,
            error?.code
          );
          // Revert on failure
          setReviews((prev) =>
            prev.map((rev) =>
              rev.id === reviewId
                ? { ...rev, isLiked: true, likesCount: rev.likesCount + 1 }
                : rev
            )
          );
          showToast("Couldn't unlike review", error?.message ?? "Unknown error", "default");
          return;
        }
      }

      // Authoritative resync: always trust the database for the final state.
      const { data: likeRows } = await supabase
        .from("review_likes")
        .select("user_id")
        .eq("review_id", reviewId);
      const count = likeRows?.length ?? 0;
      const liked = !!likeRows?.some((r) => r.user_id === currentUser.id);
      setReviews((prev) =>
        prev.map((rev) =>
          rev.id === reviewId ? { ...rev, likesCount: count, isLiked: liked } : rev
        )
      );
    },
    [currentUser.id, showToast]
  );

  const addComment = useCallback(
    async (reviewId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        showToast("Couldn't post comment", "Supabase not configured.", "default");
        return;
      }

      // Optimistic update
      const optimisticId = `com-${Date.now()}`;
      setReviews((prev) =>
        prev.map((rev) =>
          rev.id === reviewId
            ? {
                ...rev,
                comments: [
                  ...rev.comments,
                  {
                    id: optimisticId,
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

      const { data, error } = await supabase
        .from("review_comments")
        .insert({
          review_id: reviewId,
          user_id: currentUser.id,
          body: trimmed,
        })
        .select("*, profiles:user_id(id, username, display_name, avatar_url)")
        .single();

      if (error || !data) {
        console.error(
          "[review_comments] INSERT failed:",
          { reviewId, userId: currentUser.id, text: trimmed },
          error?.message,
          error?.details,
          error?.code
        );
        // Revert optimistic update on failure
        setReviews((prev) =>
          prev.map((rev) =>
            rev.id === reviewId
              ? {
                  ...rev,
                  comments: rev.comments.filter((c) => c.id !== optimisticId),
                }
              : rev
          )
        );
        showToast(
          "Couldn't post comment",
          error?.message ?? "Failed to post comment.",
          "default"
        );
        return;
      }

      const prof = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
      const realComment: CommentItem = {
        id: data.id,
        reviewId: data.review_id,
        userId: data.user_id,
        userName: prof?.display_name || prof?.username || currentUser.displayName,
        userUsername: prof?.username || currentUser.username,
        userAvatar: prof?.avatar_url || currentUser.avatarUrl,
        text: data.body,
        createdAt: data.created_at,
      };

      // Swap optimistic ID for real ID
      setReviews((prev) =>
        prev.map((rev) =>
          rev.id === reviewId
            ? {
                ...rev,
                comments: rev.comments.map((c) =>
                  c.id === optimisticId ? realComment : c
                ),
              }
            : rev
        )
      );

      showToast("Comment posted");
    },
    [currentUser, showToast]
  );

  const fetchComments = useCallback(
    async (reviewId: string): Promise<CommentItem[]> => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return [];
      const { data, error } = await supabase
        .from("review_comments")
        .select(
          "*, profiles:user_id(id, username, display_name, avatar_url)"
        )
        .eq("review_id", reviewId)
        .order("created_at", { ascending: true });
      if (error || !data) return [];
      return data.map((row) => {
        const prof = Array.isArray(row.profiles)
          ? row.profiles[0]
          : row.profiles;
        return {
          id: row.id,
          reviewId: row.review_id,
          userId: row.user_id,
          userName: prof?.display_name || prof?.username || "Unknown",
          userUsername: prof?.username || "user",
          userAvatar: prof?.avatar_url || "",
          text: row.body,
          createdAt: row.created_at,
        };
      });
    },
    []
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

  const updateListTitle = useCallback(
    async (listId: string, title: string) => {
      setLists((prev) =>
        prev.map((l) => (l.id === listId ? { ...l, title } : l))
      );

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        await supabase.from("custom_lists").update({ title }).eq("id", listId);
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

  // Live user discovery: queries Supabase profiles by display name or
  // @username (excluding the signed-in user), then merges results into
  // the friends list so Follow/Unfollow works on search hits too.
  const searchUsers = useCallback(
    async (query: string): Promise<UserProfile[]> => {
      const q = query
        .trim()
        .replace(/^@/, "")
        .replace(/[,()%_\\]/g, " ")
        .trim();
      if (!q) return [];

      const meId = currentUserRef.current.id;
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !isSupabaseConfigured() || !meId) {
        const lower = q.toLowerCase();
        return friendsRef.current.filter(
          (f) =>
            f.id !== meId &&
            (f.displayName.toLowerCase().includes(lower) ||
              f.username.toLowerCase().includes(lower))
        );
      }

      const pattern = `%${q}%`;
      const { data: initialRows, error: searchError } = await supabase
        .from("profiles")
        .select("*")
        .neq("id", meId)
        .or(
          `username.ilike.${pattern},display_name.ilike.${pattern},full_name.ilike.${pattern}`
        )
        .limit(20);
      let rows = initialRows;
      if (searchError) {
        // Retry without full_name (pre-migration databases).
        const retry = await supabase
          .from("profiles")
          .select("*")
          .neq("id", meId)
          .or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
          .limit(20);
        rows = retry.data;
      }

      if (!rows || rows.length === 0) return [];

      const { data: followRows } = await supabase
        .from("follows")
        .select("following_id, status")
        .eq("follower_id", meId)
        .in(
          "following_id",
          rows.map((r) => r.id)
        );

      const statusById = new Map<string, FollowStatus>();
      for (const f of followRows ?? []) {
        statusById.set(
          f.following_id,
          f.status === "accepted" ? "following" : "requested"
        );
      }

      const results: UserProfile[] = rows.map((p) => {
        const existing = friendsRef.current.find((f) => f.id === p.id);
        const status =
          existing?.followStatus ?? statusById.get(p.id) ?? "none";
        return {
          id: p.id,
          username: p.username,
          displayName: p.display_name || p.full_name || p.username,
          avatarUrl: p.avatar_url || "",
          bio: p.bio || "",
          followersCount: existing?.followersCount ?? 0,
          followingCount: existing?.followingCount ?? 0,
          favoriteGenres: p.favorite_genres || [],
          followStatus: status,
          isFollowing: status === "following",
        };
      });

      setFriends((prev) => {
        const merged = [...prev];
        for (const r of results) {
          const idx = merged.findIndex((f) => f.id === r.id);
          if (idx >= 0) {
            merged[idx] = {
              ...merged[idx],
              ...r,
              followersCount: merged[idx].followersCount || r.followersCount,
              followingCount: merged[idx].followingCount || r.followingCount,
            };
          } else {
            merged.push(r);
          }
        }
        return merged;
      });

      return results;
    },
    []
  );

  const toggleFollowFriend = useCallback(
    async (friendId: string) => {
      const target = friendsRef.current.find((f) => f.id === friendId);
      if (!target) return;

      const currentStatus: FollowStatus =
        target.followStatus ?? (target.isFollowing ? "following" : "none");

      const nextStatus: FollowStatus =
        currentStatus === "none" ? "requested" : "none";

      const wasAccepted = currentStatus === "following";
      const isNowAccepted = false;
      const followerDelta = wasAccepted ? -1 : 0;
      const prevFollowingCount = currentUserRef.current.followingCount;

      setFriends((prev) =>
        prev.map((f) =>
          f.id !== friendId
            ? f
            : {
                ...f,
                followStatus: nextStatus,
                isFollowing: isNowAccepted,
                followersCount: Math.max(0, f.followersCount + followerDelta),
              }
        )
      );

      if (followerDelta !== 0) {
        setCurrentUser((prev) => ({
          ...prev,
          followingCount: Math.max(0, prev.followingCount + followerDelta),
        }));
      }

      const rollback = (message: string) => {
        setFriends((prev) =>
          prev.map((f) => (f.id === friendId ? target : f))
        );
        setCurrentUser((prev) => ({
          ...prev,
          followingCount: prevFollowingCount,
        }));
        showToast("Couldn't update follow", message, "default");
      };

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        let actorId = currentUserRef.current.id;
        if (!actorId) {
          const {
            data: { user },
          } = await supabase.auth.getUser();
          actorId = user?.id ?? "";
        }
        if (!actorId) {
          rollback("Your session is not ready. Please log in again.");
          return;
        }

        if (nextStatus === "none") {
          const { error: followsError } = await supabase
            .from("follows")
            .delete()
            .eq("follower_id", actorId)
            .eq("following_id", friendId);
          if (followsError) {
            rollback(followsError.message);
            return;
          }
          await supabase
            .from("friendships")
            .delete()
            .eq("follower_id", actorId)
            .eq("following_id", friendId);
          if (currentStatus === "requested") {
            // Withdraw the follow_request notification we sent earlier.
            await supabase
              .from("notifications")
              .delete()
              .eq("user_id", friendId)
              .eq("actor_id", actorId)
              .eq("type", "follow_request");
          }
        } else {
          const { error: followsError } = await supabase
            .from("follows")
            .upsert(
              {
                follower_id: actorId,
                following_id: friendId,
                status: "pending",
              },
              { onConflict: "follower_id,following_id" }
            );
          if (followsError) {
            rollback(followsError.message);
            return;
          }
          // Notify the target about the incoming follow request.
          await supabase.from("notifications").insert({
            user_id: friendId,
            actor_id: actorId,
            type: "follow_request",
          });
        }
      }

      if (nextStatus === "requested") {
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
    },
    [showToast, supabaseUserEmail]
  );

  const acceptIncomingRequest = useCallback(
    async (requestId: string) => {
      const targetReq = incomingRequests.find((r) => r.id === requestId);
      if (!targetReq) return;

      const existingFriend = friendsRef.current.find((f) => f.id === targetReq.user.id);

      const acceptedProfile: UserProfile = {
        ...(existingFriend ?? targetReq.user),
      };

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        const { error: acceptError } = await supabase
          .from("follows")
          .update({ status: "accepted" })
          .eq("follower_id", targetReq.user.id)
          .eq("following_id", currentUser.id);
        if (acceptError) {
          showToast(
            "Couldn't accept request",
            acceptError.message,
            "default"
          );
          return;
        }
        // Resolve the follow_request notification and notify the requester.
        await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("user_id", currentUser.id)
          .eq("actor_id", targetReq.user.id)
          .eq("type", "follow_request");
        await supabase.from("notifications").insert({
          user_id: targetReq.user.id,
          actor_id: currentUser.id,
          type: "follow_accepted",
        });
      }

      setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
      setFollowers((prev) =>
        prev.some((f) => f.id === acceptedProfile.id)
          ? prev.map((f) =>
              f.id === acceptedProfile.id ? acceptedProfile : f
            )
          : [acceptedProfile, ...prev]
      );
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
      }));
      ensureUnlockedConversation(acceptedProfile);

      showToast(
        `Accepted ${targetReq.user.displayName}`,
        "Direct messaging is now unlocked in Social",
        "gold"
      );
    },
    [currentUser.id, ensureUnlockedConversation, incomingRequests, showToast, supabaseUserEmail]
  );

  const declineIncomingRequest = useCallback(
    async (requestId: string) => {
      const targetReq = incomingRequests.find((r) => r.id === requestId);
      if (!targetReq) return;

      setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));

      const supabase = getSupabaseBrowserClient();
      if (supabase && supabaseUserEmail) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", targetReq.user.id)
          .eq("following_id", currentUser.id);
        if (error) {
          setIncomingRequests((prev) => [targetReq, ...prev]);
          showToast("Couldn't decline request", error.message, "default");
          return;
        }
        // Resolve the follow_request notification.
        await supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("user_id", currentUser.id)
          .eq("actor_id", targetReq.user.id)
          .eq("type", "follow_request");
      }

      showToast(`Declined follow request`, targetReq.user.displayName);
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

  const resetPasswordForEmail = useCallback(
    async (email: string): Promise<string | null> => {
      const trimmed = email.trim();
      if (!trimmed) return "Enter your email address above first.";
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        return "Password reset requires Supabase. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.";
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
        return "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, then restart the dev server.";
      }
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return error.message;
      setSupabaseUserEmail(data.user?.email ?? email);
      showToast("Signed in to Cinesay", email, "gold");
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
        return "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, then restart the dev server.";
      }
      const cleanUsername = username
        .trim()
        .toLowerCase()
        .replace(/^@/, "")
        .replace(/[^a-z0-9_]/g, "_");
      const cleanDisplayName = displayName.trim();
      if (!cleanDisplayName) return "Please enter your full name.";
      if (cleanUsername.length < 3)
        return "Username must be at least 3 characters (letters, numbers, underscores).";

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Saved to auth.users.raw_user_meta_data; the handle_new_user
          // trigger copies these into the public.profiles row.
          data: {
            username: cleanUsername,
            display_name: cleanDisplayName,
            full_name: cleanDisplayName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/profile`,
        },
      });
      if (error) return error.message;

      // If a session already exists (email confirmation disabled), write the
      // profiles row right away so the chosen name/handle are saved even
      // when the DB trigger is not installed.
      if (data.session?.user) {
        const newUserId = data.session.user.id;
        await supabase.from("profiles").upsert(
          {
            id: newUserId,
            username: cleanUsername,
            display_name: cleanDisplayName,
            full_name: cleanDisplayName,
            avatar_url: "",
          },
          { onConflict: "id" }
        );
        setCurrentUser((prev) => ({
          ...prev,
          id: newUserId,
          username: cleanUsername,
          displayName: cleanDisplayName,
        }));
        setNeedsProfileSetup(false);
      }

      setSupabaseUserEmail(data.user?.email ?? email);
      showToast("Welcome to Cinesay", `Account ready for @${cleanUsername}`, "gold");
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
      if (supabase && supabaseUserEmail && currentUser.id) {
        // Upsert (not update) so a missing profiles row is created too.
        await supabase.from("profiles").upsert(
          {
            id: currentUser.id,
            display_name: updatedUser.displayName,
            full_name: updatedUser.displayName,
            username: updatedUser.username,
            bio: updatedUser.bio,
            avatar_url: updatedUser.avatarUrl,
            favorite_genres: updatedUser.favoriteGenres,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );
      }

      showToast("Profile updated!", `@${updatedUser.username}`, "gold");
    },
    [currentUser, showToast, supabaseUserEmail]
  );

  const completeProfileSetup = useCallback(
    async (input: {
      displayName: string;
      username: string;
      bio: string;
    }): Promise<string | null> => {
      const cleanDisplayName = input.displayName.trim();
      const cleanUsername = input.username
        .trim()
        .toLowerCase()
        .replace(/^@/, "")
        .replace(/[^a-z0-9_]/g, "_");
      if (!cleanDisplayName) return "Please enter your display name.";
      if (cleanUsername.length < 3)
        return "Username must be at least 3 characters (letters, numbers, underscores).";

      const supabase = getSupabaseBrowserClient();
      let userId = currentUser.id;
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return "Your session expired. Please log in again.";
        userId = user.id;

        await supabase.auth.updateUser({
          data: {
            display_name: cleanDisplayName,
            full_name: cleanDisplayName,
            username: cleanUsername,
          },
        });

        const { error } = await supabase.from("profiles").upsert(
          {
            id: user.id,
            username: cleanUsername,
            display_name: cleanDisplayName,
            full_name: cleanDisplayName,
            bio: input.bio.trim().slice(0, 150),
            avatar_url: currentUser.avatarUrl || "",
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );
        const profileError = error;
        if (profileError) {
          // Retry without full_name (pre-migration databases).
          const retry = await supabase.from("profiles").upsert(
            {
              id: user.id,
              username: cleanUsername,
              display_name: cleanDisplayName,
              bio: input.bio.trim().slice(0, 150),
              avatar_url: currentUser.avatarUrl || "",
              updated_at: new Date().toISOString(),
            },
            { onConflict: "id" }
          );
          if (!retry.error) {
            // fall through to success handling below
          } else if (retry.error.message.includes("duplicate")) {
            return "That username is already taken. Try another one.";
          } else {
            return retry.error.message;
          }
        }
      }

      setCurrentUser((prev) => ({
        ...prev,
        id: userId || prev.id,
        displayName: cleanDisplayName,
        username: cleanUsername,
        bio: input.bio.trim().slice(0, 150),
      }));
      setNeedsProfileSetup(false);
      showToast("Profile set up!", `@${cleanUsername}`, "gold");
      return null;
    },
    [currentUser.avatarUrl, currentUser.id, showToast]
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

      // Immediately update local context preview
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

  const clearSessionState = useCallback(() => {
    setSupabaseUserEmail(null);
    setNeedsProfileSetup(false);
    setCurrentUser(EMPTY_USER_PROFILE);
    setSettings(DEFAULT_USER_SETTINGS);
    setFriends([]);
    setFollowers([]);
    setIncomingRequests([]);
    setActivityNotifications([]);
    setReviews([]);
    setStories([]);
    setWatchlist([]);
    setFavorites([]);
    setLists([]);
    setConversations([]);
  }, []);

  const deleteAccount = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && supabaseUserEmail) {
      await supabase.auth.signOut();
    }
    clearSessionState();
    showToast("Account deleted", "Signed out and cleared local session");
  }, [clearSessionState, showToast, supabaseUserEmail]);

  const signOutSupabase = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    clearSessionState();
    showToast("Signed out");
  }, [clearSessionState, showToast]);

  const totalUnreadMessages = useMemo(
    () => conversations.reduce((acc, c) => acc + c.unreadCount, 0),
    [conversations]
  );

  const unreadNotificationsCount = useMemo(
    () =>
      incomingRequests.length +
      activityNotifications.filter(
        (n) => !n.read && n.type !== "follow_request"
      ).length,
    [incomingRequests, activityNotifications]
  );

  const value: CinesayContextValue = {
    currentUser,
    settings,
    friends,
    followers,
    reviews,
    stories,
    watchlist,
    favorites,
    lists,
    conversations,
    totalUnreadMessages,
    isLiveSupabase,
    supabaseUserEmail,
    authInitialized,
    needsProfileSetup,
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
    isCommentsDrawerOpen,
    commentDrawerReviewId,
    openCommentsDrawer,
    closeCommentsDrawer,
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
    fetchComments,
    isInWatchlist,
    toggleWatchlist,
    isFavorite,
    toggleFavorite,
    reorderFavorites,
    addStory,
    markStoryViewed,
    createList,
    updateListMovies,
    updateListTitle,
    incomingRequests,
    getFollowStatus,
    canMessageUser,
    toggleFollowFriend,
    searchUsers,
    acceptIncomingRequest,
    declineIncomingRequest,
    sendMessage,
    markConversationRead,
    updateProfile,
    completeProfileSetup,
    uploadAvatar,
    updateSettings,
    unblockUser,
    blockUser,
    changePassword,
    deleteAccount,
    signInWithSupabase,
    signUpWithSupabase,
    signOutSupabase,
  };

  return <CinesayContext.Provider value={value}>{children}</CinesayContext.Provider>;
}

export function useCinesay() {
  const ctx = useContext(CinesayContext);
  if (!ctx) throw new Error("useCinesay must be used within CinesayProvider");
  return ctx;
}
