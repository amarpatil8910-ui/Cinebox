export type MediaType = "movie" | "tv";

export interface MovieSummary {
  id: number;
  media_type?: MediaType;
  title: string;
  original_title?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count?: number;
  genre_ids?: number[];
  original_language?: string;
  popularity?: number;
}

export interface Genre {
  id: number;
  name: string;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
}

export interface WatchProvidersResult {
  link?: string;
  flatrate?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
}

export interface MovieDetails extends MovieSummary {
  runtime: number | null;
  number_of_seasons?: number | null;
  number_of_episodes?: number | null;
  tagline?: string;
  genres: Genre[];
  credits?: {
    cast: CastMember[];
    crew?: Array<{ id: number; name: string; job: string }>;
  };
  watchProviders?: WatchProvidersResult | null;
}

export interface ReviewTags {
  acting?: number;
  plot?: number;
  visuals?: number;
  soundtrack?: number;
}

export type FollowStatus = "none" | "requested" | "following";

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  favoriteGenres: string[];
  tasteMatch?: number;
  followStatus?: FollowStatus;
  isFollowing?: boolean;
}

export interface IncomingFollowRequest {
  id: string;
  user: UserProfile;
  createdAt: string;
}

export interface CommentItem {
  id: string;
  reviewId: string;
  userId: string;
  userName: string;
  userUsername: string;
  userAvatar: string;
  text: string;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  userId: string;
  user: UserProfile;
  movie: MovieSummary;
  rating: number; // 0.5 to 5.0
  tags?: ReviewTags;
  reviewText: string;
  watchedDate: string;
  isRewatch: boolean;
  hasSpoiler: boolean;
  likesCount: number;
  isLiked: boolean;
  comments: CommentItem[];
  createdAt: string;
}

export type StoryStatus = "Watching Now" | "In Theaters" | "Rewatching";

export interface StoryItem {
  id: string;
  userId: string;
  user: UserProfile;
  movie: MovieSummary;
  status: StoryStatus;
  caption: string;
  emoji: string;
  createdAt: string;
  expiresAt: string;
  viewed?: boolean;
}

export interface MovieList {
  id: string;
  userId: string;
  title: string;
  description: string;
  isRanked: boolean;
  movies: MovieSummary[];
  createdAt: string;
}

export interface SharedMoviePayload {
  id: number;
  media_type?: MediaType;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  // Attached when a specific review is shared to chat (deep-link metadata)
  reviewId?: string;
  movieId?: number;
  authorUsername?: string;
  movieTitle?: string;
  poster?: string | null;
  rating?: number;
  snippet?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  isSpoiler: boolean;
  sharedMovie?: SharedMoviePayload | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  friend: UserProfile;
  messages: ChatMessage[];
  unreadCount: number;
  lastActivityAt: string;
}

export type StoryVisibility = "everyone" | "friends" | "close_friends";
export type DmPermission = "friends" | "anyone";
export type StreamingRegion = "IN" | "US" | "GB" | "GLOBAL";

export interface NotificationSettings {
  newFollowers: boolean;
  directChats: boolean;
  storyReplies: boolean;
  reviewLikes: boolean;
}

export interface UserSettings {
  isPrivate: boolean;
  storyVisibility: StoryVisibility;
  dmPermission: DmPermission;
  defaultSpoilerProtection: boolean;
  streamingRegion: StreamingRegion;
  notifications: NotificationSettings;
  blockedUsers: Array<{
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
    blockedAt: string;
  }>;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "gold" | "violet";
}

export interface ActivityNotification {
  id: string;
  type: "like" | "comment" | "follow_request" | "follow_accepted";
  actor: UserProfile;
  movie?: MovieSummary;
  commentText?: string;
  createdAt: string;
  read: boolean;
}
