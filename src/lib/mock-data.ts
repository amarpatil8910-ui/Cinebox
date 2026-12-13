import {
  ActivityNotification,
  Conversation,
  IncomingFollowRequest,
  MovieList,
  MovieSummary,
  ReviewItem,
  StoryItem,
  UserProfile,
  UserSettings,
} from "@/types/cinebox";
import { FALLBACK_MOVIES } from "@/lib/tmdb";

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
const hoursFromNow = (h: number) => new Date(now + h * 3600 * 1000).toISOString();

export const CURRENT_USER: UserProfile = {
  id: "user-me",
  username: "amar_frames",
  displayName: "Amar Kapoor",
  avatarUrl:
    "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=256&q=80",
  bio: "Chasing midnight screenings, 35mm grain, and great soundtracks.",
  followersCount: 148,
  followingCount: 92,
  favoriteGenres: ["Sci-Fi", "Drama", "Thriller", "Romance"],
};

export const MOCK_FRIENDS: UserProfile[] = [
  {
    id: "user-maya",
    username: "maya_reels",
    displayName: "Maya Lin",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80",
    bio: "A24 apologist & late-night ramen enthusiast.",
    followersCount: 412,
    followingCount: 189,
    favoriteGenres: ["Drama", "Sci-Fi", "Romance", "Mystery"],
    tasteMatch: 94,
    followStatus: "following",
    isFollowing: true,
  },
  {
    id: "user-rohan",
    username: "rohan_cut",
    displayName: "Rohan Verma",
    avatarUrl:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80",
    bio: "Sound design nerd. Always watching Bollywood, Korean, and indie thrillers.",
    followersCount: 280,
    followingCount: 140,
    favoriteGenres: ["Thriller", "Action", "Drama", "Horror"],
    tasteMatch: 89,
    followStatus: "following",
    isFollowing: true,
  },
  {
    id: "user-elena",
    username: "elena_35mm",
    displayName: "Elena Rostova",
    avatarUrl:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80",
    bio: "European arthouse, Criterion shelves, and slow cinema.",
    followersCount: 620,
    followingCount: 204,
    favoriteGenres: ["Drama", "Romance", "Music", "History"],
    tasteMatch: 84,
    followStatus: "following",
    isFollowing: true,
  },
  {
    id: "user-kenji",
    username: "kenji_cuts",
    displayName: "Kenji Sato",
    avatarUrl:
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=256&q=80",
    bio: "Tokyo indie theaters & Studio Ghibli rewatches.",
    followersCount: 194,
    followingCount: 120,
    favoriteGenres: ["Animation", "Sci-Fi", "Drama", "Fantasy"],
    tasteMatch: 81,
    followStatus: "none",
    isFollowing: false,
  },
  {
    id: "user-sofia",
    username: "sofia_noir",
    displayName: "Sofia Alvarez",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=256&q=80",
    bio: "Courtroom dramas, neon noir, and festival recaps.",
    followersCount: 335,
    followingCount: 215,
    favoriteGenres: ["Thriller", "Mystery", "Crime", "Drama"],
    tasteMatch: 77,
    followStatus: "none",
    isFollowing: false,
  },
  {
    id: "user-nadia",
    username: "nadia_lens",
    displayName: "Nadia Okafor",
    avatarUrl:
      "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=256&q=80",
    bio: "Cinematography nerd & midnight IMAX regular.",
    followersCount: 1240,
    followingCount: 165,
    favoriteGenres: ["Sci-Fi", "Drama", "History", "Animation"],
    tasteMatch: 88,
    followStatus: "none",
    isFollowing: false,
  },
  {
    id: "user-dev",
    username: "devansh_reels",
    displayName: "Devansh Rao",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80",
    bio: "Breaking down screenplays, prestige TV, and needle drops.",
    followersCount: 890,
    followingCount: 242,
    favoriteGenres: ["Thriller", "Drama", "Music", "Crime"],
    tasteMatch: 86,
    followStatus: "none",
    isFollowing: false,
  },
  {
    id: "user-claire",
    username: "claire_cinema",
    displayName: "Claire Dubois",
    avatarUrl:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=256&q=80",
    bio: "Parisian repertory theaters, musicals, and vibrant animation.",
    followersCount: 730,
    followingCount: 198,
    favoriteGenres: ["Romance", "Music", "Animation", "Drama"],
    tasteMatch: 82,
    followStatus: "none",
    isFollowing: false,
  },
];

export const INITIAL_INCOMING_REQUESTS: IncomingFollowRequest[] = [
  {
    id: "req-kenji",
    user: MOCK_FRIENDS[3],
    createdAt: hoursAgo(1.5),
  },
  {
    id: "req-claire",
    user: MOCK_FRIENDS[7],
    createdAt: hoursAgo(6),
  },
];

const byId = (id: number): MovieSummary =>
  FALLBACK_MOVIES.find((m) => m.id === id) || FALLBACK_MOVIES[0];

export const INITIAL_ACTIVITY_NOTIFICATIONS: ActivityNotification[] = [
  {
    id: "act-1",
    type: "like",
    actor: MOCK_FRIENDS[0], // Maya Lin
    movie: byId(693134), // Dune: Part Two
    createdAt: hoursAgo(2),
    read: false,
  },
  {
    id: "act-2",
    type: "comment",
    actor: MOCK_FRIENDS[1], // Rohan Verma
    movie: byId(579974), // RRR
    commentText: "Naatu Naatu in a packed theater is unbeatable!",
    createdAt: hoursAgo(5),
    read: false,
  },
  {
    id: "act-3",
    type: "like",
    actor: MOCK_FRIENDS[2], // Elena Rostova
    movie: byId(965150), // Aftersun
    createdAt: hoursAgo(14),
    read: true,
  },
];

export const INITIAL_STORIES: StoryItem[] = [
  {
    id: "story-1",
    userId: "user-maya",
    user: MOCK_FRIENDS[0],
    movie: byId(693134), // Dune: Part Two
    status: "In Theaters",
    caption: "IMAX 70mm sound literally rattled my ribs. Unmatched scale.",
    emoji: "🤯",
    createdAt: hoursAgo(2),
    expiresAt: hoursFromNow(22),
    viewed: false,
  },
  {
    id: "story-2",
    userId: "user-rohan",
    user: MOCK_FRIENDS[1],
    movie: byId(538362), // Tumbbad
    status: "Rewatching",
    caption: "Still the best atmospheric folk horror out of India. Rain scenes are art.",
    emoji: "🌧️",
    createdAt: hoursAgo(5),
    expiresAt: hoursFromNow(19),
    viewed: false,
  },
  {
    id: "story-3",
    userId: "user-elena",
    user: MOCK_FRIENDS[2],
    movie: byId(531428), // Portrait of a Lady on Fire
    status: "Watching Now",
    caption: "Page 28 still breaks me every single time.",
    emoji: "🔥",
    createdAt: hoursAgo(9),
    expiresAt: hoursFromNow(15),
    viewed: true,
  },
  {
    id: "story-4",
    userId: "user-kenji",
    user: MOCK_FRIENDS[3],
    movie: byId(976893), // Perfect Days
    status: "Watching Now",
    caption: "Morning coffee + Wim Wenders in Tokyo = pure peace.",
    emoji: "☕",
    createdAt: hoursAgo(12),
    expiresAt: hoursFromNow(12),
    viewed: false,
  },
];

export const INITIAL_REVIEWS: ReviewItem[] = [
  {
    id: "rev-1",
    userId: "user-maya",
    user: MOCK_FRIENDS[0],
    movie: byId(666277), // Past Lives
    rating: 4.5,
    tags: { acting: 5, plot: 4, visuals: 5, soundtrack: 5 },
    reviewText:
      "Celine Song captures the quiet ache of unspoken timelines better than almost anything this decade. That final two-minute walk back to the apartment is devastating without a single melodramatic line.",
    watchedDate: "2026-12-05",
    isRewatch: false,
    hasSpoiler: false,
    likesCount: 28,
    isLiked: true,
    comments: [
      {
        id: "com-1",
        reviewId: "rev-1",
        userId: "user-rohan",
        userName: "Rohan Verma",
        userUsername: "rohan_cut",
        userAvatar: MOCK_FRIENDS[1].avatarUrl,
        text: "The Grizzly Bear needle drop at the end wrecked me too.",
        createdAt: hoursAgo(4),
      },
    ],
    createdAt: hoursAgo(6),
  },
  {
    id: "rev-2",
    userId: "user-rohan",
    user: MOCK_FRIENDS[1],
    movie: byId(496243), // Parasite
    rating: 5.0,
    tags: { acting: 5, plot: 5, visuals: 5, soundtrack: 4 },
    reviewText:
      "SPOILER THOUGHTS: The moment the former housekeeper rings the doorbell in the pouring rain and reveals the hidden bunker beneath the mansion, the entire genre shifts from dark heist comedy into razor-sharp class horror.",
    watchedDate: "2026-12-03",
    isRewatch: true,
    hasSpoiler: true,
    likesCount: 41,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(18),
  },
  {
    id: "rev-3",
    userId: "user-elena",
    user: MOCK_FRIENDS[2],
    movie: byId(915935), // Anatomy of a Fall
    rating: 4.5,
    tags: { acting: 5, plot: 5, visuals: 4, soundtrack: 4 },
    reviewText:
      "Sandra Hüller turns a courtroom procedural into an autopsy of marriage itself. Zero manipulative score—just razor-sharp dialogue and an unforgettable steel-drum loop.",
    watchedDate: "2026-11-29",
    isRewatch: false,
    hasSpoiler: false,
    likesCount: 19,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(38),
  },
  {
    id: "rev-4",
    userId: "user-me",
    user: CURRENT_USER,
    movie: byId(693134), // Dune: Part Two
    rating: 5.0,
    tags: { acting: 4, plot: 5, visuals: 5, soundtrack: 5 },
    reviewText:
      "Hans Zimmer's synth choir and Greig Fraser's monochrome Giedi Prime sequence belong in a museum. Pure tactile sci-fi opera.",
    watchedDate: "2026-12-01",
    isRewatch: true,
    hasSpoiler: false,
    likesCount: 14,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(72),
  },
  {
    id: "rev-5",
    userId: "user-me",
    user: CURRENT_USER,
    movie: byId(579974), // RRR
    rating: 4.5,
    tags: { acting: 5, plot: 4, visuals: 5, soundtrack: 5 },
    reviewText:
      "Maximalist cinema operating at 200% joy. The bridge rescue intro and Naatu Naatu alone clear half of modern blockbusters.",
    watchedDate: "2026-11-18",
    isRewatch: false,
    hasSpoiler: false,
    likesCount: 22,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(180),
  },
  {
    id: "rev-6",
    userId: "user-me",
    user: CURRENT_USER,
    movie: byId(965150), // Aftersun
    rating: 4.5,
    tags: { acting: 5, plot: 4, visuals: 5, soundtrack: 5 },
    reviewText:
      "Under Pressure will never sound the same again. Quietly devastating.",
    watchedDate: "2026-11-04",
    isRewatch: false,
    hasSpoiler: false,
    likesCount: 17,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(320),
  },
  {
    id: "rev-7",
    userId: "user-maya",
    user: MOCK_FRIENDS[0],
    movie: byId(693134), // Dune: Part Two
    rating: 5.0,
    tags: { acting: 4, plot: 5, visuals: 5, soundtrack: 5 },
    reviewText:
      "Seeing Paul ride the sandworm in 70mm IMAX felt like witnessing modern myth-making in real time.",
    watchedDate: "2026-11-28",
    isRewatch: true,
    hasSpoiler: false,
    likesCount: 33,
    isLiked: true,
    comments: [],
    createdAt: hoursAgo(44),
  },
  {
    id: "rev-8",
    userId: "user-maya",
    user: MOCK_FRIENDS[0],
    movie: byId(545611), // EEAAO
    rating: 4.5,
    tags: { acting: 5, plot: 5, visuals: 5, soundtrack: 4 },
    reviewText:
      "Maximalist chaos that somehow lands with a quiet, tender rock scene.",
    watchedDate: "2026-11-12",
    isRewatch: false,
    hasSpoiler: false,
    likesCount: 25,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(190),
  },
  {
    id: "rev-9",
    userId: "user-rohan",
    user: MOCK_FRIENDS[1],
    movie: byId(579974), // RRR
    rating: 5.0,
    tags: { acting: 5, plot: 4, visuals: 5, soundtrack: 5 },
    reviewText:
      "Pure theatrical euphoria. Rajamouli stages action with operatic conviction.",
    watchedDate: "2026-11-24",
    isRewatch: true,
    hasSpoiler: false,
    likesCount: 29,
    isLiked: true,
    comments: [],
    createdAt: hoursAgo(86),
  },
  {
    id: "rev-10",
    userId: "user-rohan",
    user: MOCK_FRIENDS[1],
    movie: byId(84105), // Mirzapur
    rating: 4.5,
    tags: { acting: 5, plot: 4, visuals: 4, soundtrack: 4 },
    reviewText:
      "Pankaj Tripathi commands every frame with whispered menace.",
    watchedDate: "2026-11-10",
    isRewatch: false,
    hasSpoiler: false,
    likesCount: 16,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(230),
  },
  {
    id: "rev-11",
    userId: "user-kenji",
    user: MOCK_FRIENDS[3],
    movie: byId(129), // Spirited Away
    rating: 5.0,
    tags: { acting: 5, plot: 5, visuals: 5, soundtrack: 5 },
    reviewText:
      "Joe Hisaishi's train sequence across the flooded horizon remains cinema's purest magic.",
    watchedDate: "2026-12-02",
    isRewatch: true,
    hasSpoiler: false,
    likesCount: 37,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(30),
  },
  {
    id: "rev-12",
    userId: "user-sofia",
    user: MOCK_FRIENDS[4],
    movie: byId(1396), // Breaking Bad
    rating: 5.0,
    tags: { acting: 5, plot: 5, visuals: 5, soundtrack: 4 },
    reviewText:
      "Rewatching Season 5 reminds you there isn't a single wasted frame in the entire series.",
    watchedDate: "2026-11-21",
    isRewatch: true,
    hasSpoiler: false,
    likesCount: 24,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(110),
  },
  {
    id: "rev-13",
    userId: "user-nadia",
    user: MOCK_FRIENDS[5],
    movie: byId(872585), // Oppenheimer
    rating: 5.0,
    tags: { acting: 5, plot: 5, visuals: 5, soundtrack: 5 },
    reviewText:
      "Ludwig Göransson's violin motif builds dread like a ticking Geiger counter. Nolan turns three hours of hearings and physics chalkboards into an unforgettable thriller.",
    watchedDate: "2026-12-06",
    isRewatch: true,
    hasSpoiler: false,
    likesCount: 84,
    isLiked: false,
    comments: [
      {
        id: "com-2",
        reviewId: "rev-13",
        userId: "user-dev",
        userName: "Devansh Rao",
        userUsername: "devansh_reels",
        userAvatar: MOCK_FRIENDS[6].avatarUrl,
        text: "The Trinity test silence followed by the shockwave still gives chills.",
        createdAt: hoursAgo(5),
      },
    ],
    createdAt: hoursAgo(12),
  },
  {
    id: "rev-14",
    userId: "user-dev",
    user: MOCK_FRIENDS[6],
    movie: byId(569094), // Spider-Verse
    rating: 5.0,
    tags: { acting: 5, plot: 5, visuals: 5, soundtrack: 5 },
    reviewText:
      "Every single universe looks like an art book come alive—watercolor Gwen, punk collage Hobie, and a cliffhanger that earns every second.",
    watchedDate: "2026-12-04",
    isRewatch: false,
    hasSpoiler: false,
    likesCount: 71,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(22),
  },
  {
    id: "rev-15",
    userId: "user-claire",
    user: MOCK_FRIENDS[7],
    movie: byId(313369), // La La Land
    rating: 4.5,
    tags: { acting: 5, plot: 4, visuals: 5, soundtrack: 5 },
    reviewText:
      "That final epilogue montage rewrites the entire movie in five wordless minutes. Pure bittersweet magic in technicolor.",
    watchedDate: "2026-12-02",
    isRewatch: true,
    hasSpoiler: false,
    likesCount: 63,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(34),
  },
  {
    id: "rev-16",
    userId: "user-nadia",
    user: MOCK_FRIENDS[5],
    movie: byId(93405), // Squid Game
    rating: 4.5,
    tags: { acting: 5, plot: 5, visuals: 5, soundtrack: 4 },
    reviewText:
      "Pastel Escher staircases hiding brutal desperation—still one of the sharpest visual allegories television has ever produced.",
    watchedDate: "2026-11-29",
    isRewatch: false,
    hasSpoiler: false,
    likesCount: 54,
    isLiked: false,
    comments: [],
    createdAt: hoursAgo(52),
  },
];

export const INITIAL_WATCHLIST: MovieSummary[] = [
  byId(976893), // Perfect Days
  byId(538362), // Tumbbad
  byId(937287), // Challengers
  byId(129),    // Spirited Away
];

export const INITIAL_FAVORITES: MovieSummary[] = [
  byId(693134), // Dune: Part Two
  byId(496243), // Parasite
  byId(129),    // Spirited Away
  byId(579974), // RRR
];

export const INITIAL_LISTS: MovieList[] = [
  {
    id: "list-1",
    userId: "user-me",
    title: "Late-Night Neon & Rain",
    description: "Films with unforgettable nocturnal cinematography and moody soundscapes.",
    isRanked: true,
    movies: [byId(496243), byId(666277), byId(990101), byId(313369)],
    createdAt: hoursAgo(120),
  },
  {
    id: "list-2",
    userId: "user-me",
    title: "Global Cinema Must-Watches",
    description: "Essential masterpieces across Seoul, Hyderabad, Paris, and Tokyo.",
    isRanked: false,
    movies: [byId(579974), byId(531428), byId(129), byId(20453)],
    createdAt: hoursAgo(240),
  },
];

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: "conv-maya",
    friend: MOCK_FRIENDS[0],
    unreadCount: 2,
    lastActivityAt: hoursAgo(0.4),
    messages: [
      {
        id: "msg-1",
        senderId: "user-maya",
        receiverId: "user-me",
        content: "Have you watched Past Lives yet? I just logged it and can't stop thinking about the ending.",
        isSpoiler: false,
        sharedMovie: {
          id: 666277,
          title: "Past Lives",
          poster_path: byId(666277).poster_path,
          backdrop_path: byId(666277).backdrop_path,
          release_date: byId(666277).release_date,
          vote_average: byId(666277).vote_average,
        },
        createdAt: hoursAgo(3),
      },
      {
        id: "msg-2",
        senderId: "user-me",
        receiverId: "user-maya",
        content: "Yes! That final shot when she walks back to her husband on the stoop broke me.",
        isSpoiler: false,
        createdAt: hoursAgo(2.5),
      },
      {
        id: "msg-3",
        senderId: "user-maya",
        receiverId: "user-me",
        content: "Also, wait till you see the Dune: Part Two twist when Paul drinks the Water of Life and discovers his bloodline!",
        isSpoiler: true,
        createdAt: hoursAgo(0.5),
      },
      {
        id: "msg-4",
        senderId: "user-maya",
        receiverId: "user-me",
        content: "Sending this to our weekend double-feature queue too!",
        isSpoiler: false,
        sharedMovie: {
          id: 937287,
          title: "Challengers",
          poster_path: byId(937287).poster_path,
          backdrop_path: byId(937287).backdrop_path,
          release_date: byId(937287).release_date,
          vote_average: byId(937287).vote_average,
        },
        createdAt: hoursAgo(0.4),
      },
    ],
  },
  {
    id: "conv-rohan",
    friend: MOCK_FRIENDS[1],
    unreadCount: 0,
    lastActivityAt: hoursAgo(5),
    messages: [
      {
        id: "msg-5",
        senderId: "user-rohan",
        receiverId: "user-me",
        content: "Put this at #1 on your spooky weekend watchlist ASAP.",
        isSpoiler: false,
        sharedMovie: {
          id: 538362,
          title: "Tumbbad",
          poster_path: byId(538362).poster_path,
          backdrop_path: byId(538362).backdrop_path,
          release_date: byId(538362).release_date,
          vote_average: byId(538362).vote_average,
        },
        createdAt: hoursAgo(5),
      },
    ],
  },
  {
    id: "conv-elena",
    friend: MOCK_FRIENDS[2],
    unreadCount: 1,
    lastActivityAt: hoursAgo(14),
    messages: [
      {
        id: "msg-6",
        senderId: "user-elena",
        receiverId: "user-me",
        content: "If you liked Anatomy of a Fall, this French masterpiece is essential.",
        isSpoiler: false,
        sharedMovie: {
          id: 531428,
          title: "Portrait of a Lady on Fire",
          poster_path: byId(531428).poster_path,
          backdrop_path: byId(531428).backdrop_path,
          release_date: byId(531428).release_date,
          vote_average: byId(531428).vote_average,
        },
        createdAt: hoursAgo(14),
      },
    ],
  },
];

export interface FriendCollectionSeed {
  favorites: MovieSummary[];
  watchlist: MovieSummary[];
  lists: MovieList[];
}

export const FRIEND_COLLECTIONS: Record<string, FriendCollectionSeed> = {
  "user-maya": {
    favorites: [byId(666277), byId(693134), byId(545611), byId(965150), byId(313369), byId(531428)],
    watchlist: [byId(976893), byId(915935), byId(937287), byId(129), byId(93405), byId(872585)],
    lists: [
      {
        id: "maya-list-1",
        userId: "user-maya",
        title: "A24 & Quiet Heartbreak",
        description: "Tender, devastating character studies that linger for weeks.",
        isRanked: true,
        movies: [byId(666277), byId(965150), byId(545611), byId(531428), byId(313369)],
        createdAt: hoursAgo(90),
      },
      {
        id: "maya-list-2",
        userId: "user-maya",
        title: "70mm IMAX Essentials",
        description: "Visceral sci-fi & spectacles meant for the biggest screen.",
        isRanked: false,
        movies: [byId(693134), byId(872585), byId(569094), byId(579974)],
        createdAt: hoursAgo(210),
      },
    ],
  },
  "user-rohan": {
    favorites: [byId(496243), byId(579974), byId(538362), byId(84105), byId(20453), byId(1396)],
    watchlist: [byId(93405), byId(693134), byId(915935), byId(990101), byId(872585), byId(937287)],
    lists: [
      {
        id: "rohan-list-1",
        userId: "user-rohan",
        title: "Indian Cinema & Series Essentials",
        description: "From folk horror and crime sagas to big-screen euphoria.",
        isRanked: true,
        movies: [byId(538362), byId(579974), byId(84105), byId(20453), byId(990101)],
        createdAt: hoursAgo(140),
      },
    ],
  },
  "user-elena": {
    favorites: [byId(915935), byId(531428), byId(976893), byId(965150), byId(313369), byId(666277)],
    watchlist: [byId(496243), byId(129), byId(990101), byId(937287), byId(872585), byId(545611)],
    lists: [
      {
        id: "elena-list-1",
        userId: "user-elena",
        title: "Palme d'Or & Festival Greats",
        description: "European courtroom tension, painterly romance, and slow cinema.",
        isRanked: true,
        movies: [byId(531428), byId(915935), byId(496243), byId(976893)],
        createdAt: hoursAgo(160),
      },
    ],
  },
  "user-kenji": {
    favorites: [byId(129), byId(976893), byId(569094), byId(496243), byId(93405), byId(693134)],
    watchlist: [byId(545611), byId(666277), byId(538362), byId(965150), byId(313369), byId(579974)],
    lists: [
      {
        id: "kenji-list-1",
        userId: "user-kenji",
        title: "Tokyo & Animated Masterworks",
        description: "Hand-drawn worlds, quiet morning routines, and multiverse energy.",
        isRanked: true,
        movies: [byId(129), byId(976893), byId(569094), byId(545611)],
        createdAt: hoursAgo(75),
      },
    ],
  },
  "user-sofia": {
    favorites: [byId(1396), byId(496243), byId(915935), byId(872585), byId(93405), byId(84105)],
    watchlist: [byId(693134), byId(538362), byId(937287), byId(666277), byId(531428), byId(976893)],
    lists: [
      {
        id: "sofia-list-1",
        userId: "user-sofia",
        title: "Prestige Crime & Mystery",
        description: "High-stakes moral spirals and razor-sharp thrillers.",
        isRanked: true,
        movies: [byId(1396), byId(496243), byId(915935), byId(93405), byId(84105)],
        createdAt: hoursAgo(105),
      },
    ],
  },
  "user-nadia": {
    favorites: [byId(872585), byId(693134), byId(93405), byId(496243), byId(569094), byId(129)],
    watchlist: [byId(915935), byId(976893), byId(538362), byId(666277), byId(531428), byId(990101)],
    lists: [
      {
        id: "nadia-list-1",
        userId: "user-nadia",
        title: "Score-Driven Masterpieces",
        description: "Films where the soundtrack is practically a lead character.",
        isRanked: true,
        movies: [byId(872585), byId(693134), byId(313369), byId(129)],
        createdAt: hoursAgo(60),
      },
    ],
  },
  "user-dev": {
    favorites: [byId(569094), byId(545611), byId(1396), byId(579974), byId(496243), byId(872585)],
    watchlist: [byId(937287), byId(965150), byId(538362), byId(976893), byId(915935), byId(20453)],
    lists: [
      {
        id: "dev-list-1",
        userId: "user-dev",
        title: "Visual Fireworks & Pacing",
        description: "Electrifying editing, kinetic animation, and tight scripts.",
        isRanked: true,
        movies: [byId(569094), byId(545611), byId(579974), byId(1396)],
        createdAt: hoursAgo(80),
      },
    ],
  },
  "user-claire": {
    favorites: [byId(313369), byId(531428), byId(129), byId(666277), byId(965150), byId(976893)],
    watchlist: [byId(545611), byId(937287), byId(569094), byId(990101), byId(20453), byId(915935)],
    lists: [
      {
        id: "claire-list-1",
        userId: "user-claire",
        title: "Bittersweet Color Palettes",
        description: "Musicals, painterly romance, and unforgettable finales.",
        isRanked: false,
        movies: [byId(313369), byId(531428), byId(666277), byId(965150)],
        createdAt: hoursAgo(125),
      },
    ],
  },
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

export const INITIAL_USER_SETTINGS: UserSettings = {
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
  blockedUsers: [
    {
      id: "user-blocked-1",
      username: "spoiler_bot_99",
      displayName: "Spoiler Alert Bot",
      avatarUrl: "",
      blockedAt: hoursAgo(96),
    },
  ],
};
