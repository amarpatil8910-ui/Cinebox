import {
  CastMember,
  Genre,
  MediaType,
  MovieDetails,
  MovieSummary,
  WatchProvidersResult,
} from "@/types/cinesay";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export const TMDB_GENRE_MAP: Record<number, string> = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Sci-Fi",
  53: "Thriller",
  10752: "War",
  37: "Western",
  10759: "Action & Adventure",
  10762: "Kids",
  10764: "Reality",
  10765: "Sci-Fi & Fantasy",
  10768: "War & Politics",
};

interface RawTmdbMedia {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
  original_language?: string;
  popularity?: number;
}

export function normalizeTmdbItem(
  raw: RawTmdbMedia,
  fallbackType: MediaType = "movie"
): MovieSummary {
  const resolvedType: MediaType =
    raw.media_type === "tv" || raw.media_type === "movie"
      ? raw.media_type
      : raw.first_air_date !== undefined && raw.release_date === undefined
      ? "tv"
      : fallbackType;

  return {
    id: raw.id,
    media_type: resolvedType,
    title: raw.title || raw.name || "Untitled",
    original_title: raw.original_title || raw.original_name,
    overview: raw.overview || "",
    poster_path: raw.poster_path ?? null,
    backdrop_path: raw.backdrop_path ?? null,
    release_date: raw.release_date || raw.first_air_date || "",
    vote_average: raw.vote_average ?? 0,
    vote_count: raw.vote_count,
    genre_ids: raw.genre_ids,
    original_language: raw.original_language,
    popularity: raw.popularity,
  };
}

export function getTmdbApiKey(): string {
  return process.env.NEXT_PUBLIC_TMDB_API_KEY?.trim() || "";
}

export function isTmdbConfigured(): boolean {
  return Boolean(getTmdbApiKey());
}

export function getPosterUrl(
  posterPath: string | null | undefined,
  size: "w185" | "w342" | "w500" | "w780" = "w500"
): string | null {
  if (!posterPath) return null;
  if (posterPath.startsWith("http")) return posterPath;
  return `${TMDB_IMAGE_BASE}/${size}${posterPath}`;
}

export function getBackdropUrl(
  backdropPath: string | null | undefined,
  size: "w780" | "w1280" | "original" = "w1280"
): string | null {
  if (!backdropPath) return null;
  if (backdropPath.startsWith("http")) return backdropPath;
  return `${TMDB_IMAGE_BASE}/${size}${backdropPath}`;
}

async function tmdbFetch<T>(
  endpoint: string,
  params: Record<string, string | number | boolean> = {}
): Promise<T | null> {
  const apiKey = getTmdbApiKey();
  if (!apiKey) return null;

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  const isV4Bearer = apiKey.length > 48;

  if (!isV4Bearer) {
    url.searchParams.set("api_key", apiKey);
  }
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.set(k, String(v));
    }
  });

  try {
    const res = await fetch(url.toString(), {
      headers: isV4Bearer
        ? {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          }
        : { "Content-Type": "application/json" },
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/**
 * Curated global fallback catalog (Hollywood, Korean, Bollywood, Japanese, European, Indie)
 * Ensures every search, detail view, story creator, and chat picker works seamlessly out of the box.
 */
export const FALLBACK_MOVIES: MovieDetails[] = [
  {
    id: 693134,
    title: "Dune: Part Two",
    overview:
      "Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a path of revenge against the conspirators who destroyed his family.",
    poster_path: "/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg",
    backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg",
    release_date: "2024-02-27",
    vote_average: 8.3,
    vote_count: 5400,
    genre_ids: [878, 12],
    original_language: "en",
    runtime: 166,
    tagline: "Long live the fighters.",
    genres: [
      { id: 878, name: "Sci-Fi" },
      { id: 12, name: "Adventure" },
    ],
    credits: {
      cast: [
        { id: 1190668, name: "Timothée Chalamet", character: "Paul Atreides", profile_path: "/BE2sdjpgsa2rNTFa66f7upkaOP.jpg" },
        { id: 505710, name: "Zendaya", character: "Chani", profile_path: "/3WdOloHpjtjL96uVOhFRRCcYSwq.jpg" },
        { id: 933238, name: "Rebecca Ferguson", character: "Lady Jessica", profile_path: "/lJloTOheuQSirSLXNA3JHsrMNfH.jpg" },
        { id: 3810, name: "Javier Bardem", character: "Stilgar", profile_path: "/IShnFg6ijWhpbu29dFBd9PtqFP.jpg" },
      ],
    },
    watchProviders: {
      flatrate: [
        { provider_id: 1899, provider_name: "Max", logo_path: "/6Q3ZYUNA9Hsgj6iWnVsw2gR5V6z.jpg" },
      ],
      rent: [
        { provider_id: 2, provider_name: "Apple TV", logo_path: "/9ghgSC0MA082EL6HLCW3GalykFD.jpg" },
        { provider_id: 10, provider_name: "Amazon Video", logo_path: "/seGSXajazLMCKGB5hnRCidtjay1.jpg" },
      ],
    },
  },
  {
    id: 496243,
    title: "Parasite",
    original_title: "기생충",
    overview:
      "All unemployed, Ki-taek's family takes peculiar interest in the wealthy and glamorous Parks for their livelihood until they get entangled in an unexpected incident.",
    poster_path: "/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg",
    backdrop_path: "/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg",
    release_date: "2019-05-30",
    vote_average: 8.5,
    vote_count: 18200,
    genre_ids: [35, 53, 18],
    original_language: "ko",
    runtime: 133,
    tagline: "Act like you own the place.",
    genres: [
      { id: 35, name: "Comedy" },
      { id: 53, name: "Thriller" },
      { id: 18, name: "Drama" },
    ],
    credits: {
      cast: [
        { id: 20738, name: "Song Kang-ho", character: "Kim Ki-taek", profile_path: "/7dw9z0x4dV2A6R1y6L8mJ8l1P6k.jpg" },
        { id: 1254611, name: "Choi Woo-shik", character: "Kim Ki-woo", profile_path: "/bE6x9B2N5dI6x3Z5i5x6C1tG1g.jpg" },
        { id: 1442583, name: "Park So-dam", character: "Kim Ki-jung", profile_path: "/7A3E3W2B4W0hW7Y9b0R9o4M1bR.jpg" },
      ],
    },
    watchProviders: {
      flatrate: [
        { provider_id: 1899, provider_name: "Max", logo_path: "/6Q3ZYUNA9Hsgj6iWnVsw2gR5V6z.jpg" },
      ],
    },
  },
  {
    id: 579974,
    title: "RRR",
    overview:
      "A fearless revolutionary and an officer in the British force, who once shared a deep bond, decide to join forces and chart out an inspirational path of freedom against the despotic rulers.",
    poster_path: "/nEufeZlyAOLqO2brrs0yeF1lgXO.jpg",
    backdrop_path: "/i0Y0wP8H6SRgjr6QmuwbtQbSsFH.jpg",
    release_date: "2022-03-24",
    vote_average: 7.8,
    vote_count: 1300,
    genre_ids: [28, 18],
    original_language: "te",
    runtime: 182,
    tagline: "Rise. Roar. Revolt.",
    genres: [
      { id: 28, name: "Action" },
      { id: 18, name: "Drama" },
    ],
    credits: {
      cast: [
        { id: 148037, name: "N.T. Rama Rao Jr.", character: "Komaram Bheem", profile_path: null },
        { id: 148040, name: "Ram Charan", character: "Alluri Sitarama Raju", profile_path: null },
        { id: 1108120, name: "Alia Bhatt", character: "Sita", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [
        { provider_id: 8, provider_name: "Netflix", logo_path: "/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg" },
      ],
    },
  },
  {
    id: 666277,
    title: "Past Lives",
    overview:
      "Nora and Hae Sung, two deeply connected childhood friends, are wrested apart after Nora's family emigrates from South Korea. Twenty years later, they are reunited for one fateful week.",
    poster_path: "/k3waqVXSnvCZWfJYNtdamTgTtTA.jpg",
    backdrop_path: "/7gFEPIcJ8wL2aA9pZ6q8X0P0w5b.jpg",
    release_date: "2023-06-02",
    vote_average: 7.8,
    vote_count: 1900,
    genre_ids: [18, 10749],
    original_language: "en",
    runtime: 106,
    tagline: "Love and destiny across lifetimes.",
    genres: [
      { id: 18, name: "Drama" },
      { id: 10749, name: "Romance" },
    ],
    credits: {
      cast: [
        { id: 1179871, name: "Greta Lee", character: "Nora", profile_path: null },
        { id: 1164836, name: "Teo Yoo", character: "Hae Sung", profile_path: null },
        { id: 1169581, name: "John Magaro", character: "Arthur", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [
        { provider_id: 531, provider_name: "Paramount+", logo_path: "/h5DcR0J2EESLitnhR8xLG1QymTE.jpg" },
      ],
    },
  },
  {
    id: 531428,
    title: "Portrait of a Lady on Fire",
    original_title: "Portrait de la jeune fille en feu",
    overview:
      "On an isolated island in Brittany at the end of the eighteenth century, a female painter is obliged to paint a wedding portrait of a young woman.",
    poster_path: "/2LquGwEhbg3soxSCs9VNyh5VJd9.jpg",
    backdrop_path: "/pQd9J3q2G2R7iM1z2t2c4W7i8P2.jpg",
    release_date: "2019-09-18",
    vote_average: 8.1,
    vote_count: 2500,
    genre_ids: [18, 10749],
    original_language: "fr",
    runtime: 122,
    tagline: "Do not regret. Remember.",
    genres: [
      { id: 18, name: "Drama" },
      { id: 10749, name: "Romance" },
    ],
    credits: {
      cast: [
        { id: 547198, name: "Noémie Merlant", character: "Marianne", profile_path: null },
        { id: 104431, name: "Adèle Haenel", character: "Héloïse", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [
        { provider_id: 15, provider_name: "Hulu", logo_path: "/bxBlRPEPpMVDc4jMhSrTf2339DW.jpg" },
      ],
    },
  },
  {
    id: 129,
    title: "Spirited Away",
    original_title: "千と千尋の神隠し",
    overview:
      "A young girl, Chihiro, becomes trapped in a strange new world of spirits. When her parents undergo a mysterious transformation, she must call upon the courage she never knew she had.",
    poster_path: "/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg",
    backdrop_path: "/mSDsSDwaP3E7dEfUPWy4J0djt4O.jpg",
    release_date: "2001-07-20",
    vote_average: 8.5,
    vote_count: 16400,
    genre_ids: [16, 10751, 14],
    original_language: "ja",
    runtime: 125,
    tagline: "Nothing that happens is ever forgotten.",
    genres: [
      { id: 16, name: "Animation" },
      { id: 14, name: "Fantasy" },
      { id: 10751, name: "Family" },
    ],
    credits: {
      cast: [
        { id: 19588, name: "Rumi Hiiragi", character: "Chihiro Ogino (voice)", profile_path: null },
        { id: 19589, name: "Miyu Irino", character: "Haku (voice)", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [
        { provider_id: 1899, provider_name: "Max", logo_path: "/6Q3ZYUNA9Hsgj6iWnVsw2gR5V6z.jpg" },
      ],
    },
  },
  {
    id: 545611,
    title: "Everything Everywhere All at Once",
    overview:
      "An aging Chinese immigrant is swept up in an insane adventure, where she alone can save what's important to her by connecting with the lives she could have led in other universes.",
    poster_path: "/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg",
    backdrop_path: "/fIwiFxe3WPuWi8Y0vH7bC9zP9H8.jpg",
    release_date: "2022-03-24",
    vote_average: 7.8,
    vote_count: 6400,
    genre_ids: [28, 12, 878],
    original_language: "en",
    runtime: 139,
    tagline: "The universe is so much bigger than you realize.",
    genres: [
      { id: 28, name: "Action" },
      { id: 12, name: "Adventure" },
      { id: 878, name: "Sci-Fi" },
    ],
    credits: {
      cast: [
        { id: 1620, name: "Michelle Yeoh", character: "Evelyn Wang", profile_path: null },
        { id: 690, name: "Ke Huy Quan", character: "Waymond Wang", profile_path: null },
        { id: 1344062, name: "Stephanie Hsu", character: "Joy Wang / Jobu Tupaki", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [
        { provider_id: 1899, provider_name: "Max", logo_path: "/6Q3ZYUNA9Hsgj6iWnVsw2gR5V6z.jpg" },
      ],
    },
  },
  {
    id: 965150,
    title: "Aftersun",
    overview:
      "Sophie reflects on the shared joy and private melancholy of a holiday she took with her father twenty years earlier. Memories real and imagined fill the gaps between miniDV footage.",
    poster_path: "/evKz85EKouVbUB51x5fZQ7Y3S5b.jpg",
    backdrop_path: "/3oP3M3F1P9h5M2i2n8s2K1r4Q6M.jpg",
    release_date: "2022-10-21",
    vote_average: 7.7,
    vote_count: 1400,
    genre_ids: [18],
    original_language: "en",
    runtime: 102,
    tagline: "Memory burns brighter than the sun.",
    genres: [{ id: 18, name: "Drama" }],
    credits: {
      cast: [
        { id: 2326151, name: "Paul Mescal", character: "Calum", profile_path: null },
        { id: 3447329, name: "Frankie Corio", character: "Sophie", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 175, provider_name: "MUBI", logo_path: "/fj9Y8iBowGQc97j7S2hM2A0nC0P.jpg" }],
    },
  },
  {
    id: 538362,
    title: "Tumbbad",
    overview:
      "A mythological story about a goddess who created the entire universe. The plot revolves around the consequences when humans build a temple for her first-born.",
    poster_path: "/uW1Q2N3L9H8o7f4g0j8s1k0o5G0.jpg",
    backdrop_path: null,
    release_date: "2018-10-12",
    vote_average: 8.2,
    vote_count: 390,
    genre_ids: [27, 14, 18],
    original_language: "hi",
    runtime: 104,
    tagline: "Greed has a way of haunting generations.",
    genres: [
      { id: 27, name: "Horror" },
      { id: 14, name: "Fantasy" },
      { id: 18, name: "Drama" },
    ],
    credits: {
      cast: [
        { id: 1327512, name: "Sohum Shah", character: "Vinayak Rao", profile_path: null },
        { id: 2110790, name: "Jyoti Malshe", character: "Vinayak's Wife", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 119, provider_name: "Prime Video", logo_path: "/emthp39XA2YScoYL1p0sdbAH2WA.jpg" }],
    },
  },
  {
    id: 20453,
    title: "3 Idiots",
    overview:
      "Two friends are searching for their long lost companion. They revisit their college days and recall the memories of their friend who inspired them to think differently.",
    poster_path: "/66A9MqXOyVFCssoloscw79z8Tew.jpg",
    backdrop_path: "/u9iQ0m1Z2B5C7q9N9hR2x7j2bP3.jpg",
    release_date: "2009-12-25",
    vote_average: 8.0,
    vote_count: 2400,
    genre_ids: [18, 35],
    original_language: "hi",
    runtime: 170,
    tagline: "All is well.",
    genres: [
      { id: 18, name: "Drama" },
      { id: 35, name: "Comedy" },
    ],
    credits: {
      cast: [
        { id: 52763, name: "Aamir Khan", character: "Rancho", profile_path: null },
        { id: 85455, name: "R. Madhavan", character: "Farhan Qureshi", profile_path: null },
        { id: 85456, name: "Sharman Joshi", character: "Raju Rastogi", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 8, provider_name: "Netflix", logo_path: "/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg" }],
    },
  },
  {
    id: 976893,
    title: "Perfect Days",
    overview:
      "Hirayama seems utterly content with his simple life as a cleaner of toilets in Tokyo. Outside of his structured everyday routine he enjoys his passion for music and for books.",
    poster_path: "/mjEk5Wwx6TYV528g6q1B1N8n3tV.jpg",
    backdrop_path: "/n3eR7mM7F5d4k8Q7s5P3R1w2H6y.jpg",
    release_date: "2023-11-10",
    vote_average: 7.9,
    vote_count: 1100,
    genre_ids: [18],
    original_language: "ja",
    runtime: 124,
    tagline: "Next time is next time. Now is now.",
    genres: [{ id: 18, name: "Drama" }],
    credits: {
      cast: [{ id: 24563, name: "Kōji Yakusho", character: "Hirayama", profile_path: null }],
    },
    watchProviders: {
      flatrate: [{ provider_id: 175, provider_name: "MUBI", logo_path: "/fj9Y8iBowGQc97j7S2hM2A0nC0P.jpg" }],
    },
  },
  {
    id: 915935,
    title: "Anatomy of a Fall",
    original_title: "Anatomie d'une chute",
    overview:
      "A woman is suspected of her husband's murder, and their blind son faces a moral dilemma as the sole witness.",
    poster_path: "/kQs6keheMwCxJxrzV83VUwFtHkB.jpg",
    backdrop_path: "/fGe1ej335XbqN1j908mY1a8k6W6.jpg",
    release_date: "2023-08-23",
    vote_average: 7.7,
    vote_count: 2300,
    genre_ids: [53, 9648, 80, 18],
    original_language: "fr",
    runtime: 151,
    tagline: "Did she do it?",
    genres: [
      { id: 53, name: "Thriller" },
      { id: 9648, name: "Mystery" },
      { id: 18, name: "Drama" },
    ],
    credits: {
      cast: [{ id: 73784, name: "Sandra Hüller", character: "Sandra Voyter", profile_path: null }],
    },
    watchProviders: {
      flatrate: [{ provider_id: 15, provider_name: "Hulu", logo_path: "/bxBlRPEPpMVDc4jMhSrTf2339DW.jpg" }],
    },
  },
  {
    id: 569094,
    title: "Spider-Man: Across the Spider-Verse",
    overview:
      "After reuniting with Gwen Stacy, Brooklyn's full-time, friendly neighborhood Spider-Man is catapulted across the Multiverse.",
    poster_path: "/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg",
    backdrop_path: "/4HodYYKEIsGOdinkGi2Ucz6X9i0.jpg",
    release_date: "2023-05-31",
    vote_average: 8.4,
    vote_count: 6800,
    genre_ids: [16, 28, 12, 878],
    original_language: "en",
    runtime: 140,
    tagline: "It's how you wear the mask that matters.",
    genres: [
      { id: 16, name: "Animation" },
      { id: 28, name: "Action" },
      { id: 878, name: "Sci-Fi" },
    ],
    credits: {
      cast: [
        { id: 587506, name: "Shameik Moore", character: "Miles Morales (voice)", profile_path: null },
        { id: 130640, name: "Hailee Steinfeld", character: "Gwen Stacy (voice)", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 8, provider_name: "Netflix", logo_path: "/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg" }],
    },
  },
  {
    id: 937287,
    title: "Challengers",
    overview:
      "Tennis player turned coach Tashi has taken her husband, Art, and transformed him into a world-famous Grand Slam champion. To jolt him out of his recent losing streak, she signs him up for a Challenger event.",
    poster_path: "/H6vke7zGiuLsz4v4RPeReb9rsv.jpg",
    backdrop_path: "/cZmOrN2zF0eW3V1yF4z4x4N7v9M.jpg",
    release_date: "2024-04-18",
    vote_average: 7.2,
    vote_count: 1600,
    genre_ids: [18, 10749],
    original_language: "en",
    runtime: 131,
    tagline: "Her game. Her rules.",
    genres: [
      { id: 18, name: "Drama" },
      { id: 10749, name: "Romance" },
    ],
    credits: {
      cast: [
        { id: 505710, name: "Zendaya", character: "Tashi Duncan", profile_path: null },
        { id: 1648673, name: "Mike Faist", character: "Art Donaldson", profile_path: null },
        { id: 1582680, name: "Josh O'Connor", character: "Patrick Zweig", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 119, provider_name: "Prime Video", logo_path: "/emthp39XA2YScoYL1p0sdbAH2WA.jpg" }],
    },
  },
  {
    id: 872585,
    title: "Oppenheimer",
    overview:
      "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II.",
    poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
    backdrop_path: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg",
    release_date: "2023-07-19",
    vote_average: 8.1,
    vote_count: 9200,
    genre_ids: [18, 36],
    original_language: "en",
    runtime: 181,
    tagline: "The world forever changes.",
    genres: [
      { id: 18, name: "Drama" },
      { id: 36, name: "History" },
    ],
    credits: {
      cast: [
        { id: 2037, name: "Cillian Murphy", character: "J. Robert Oppenheimer", profile_path: null },
        { id: 5081, name: "Emily Blunt", character: "Kitty Oppenheimer", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 386, provider_name: "Peacock", logo_path: "/xTHltMrZPAJFRQ6qyhQou2t74jR.jpg" }],
    },
  },
  {
    id: 313369,
    title: "La La Land",
    overview:
      "Mia, an aspiring actress, serves lattes to movie stars in between auditions and Sebastian, a jazz musician, scrapes by playing cocktail party gigs in dingy bars.",
    poster_path: "/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg",
    backdrop_path: "/nadTlnTE6DdgmYsN4iWc2a2wiaI.jpg",
    release_date: "2016-11-29",
    vote_average: 7.9,
    vote_count: 16500,
    genre_ids: [35, 18, 10749, 10402],
    original_language: "en",
    runtime: 128,
    tagline: "Here's to the fools who dream.",
    genres: [
      { id: 18, name: "Drama" },
      { id: 10749, name: "Romance" },
      { id: 10402, name: "Music" },
    ],
    credits: {
      cast: [
        { id: 54693, name: "Emma Stone", character: "Mia Dolan", profile_path: null },
        { id: 30614, name: "Ryan Gosling", character: "Sebastian Wilder", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 8, provider_name: "Netflix", logo_path: "/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg" }],
    },
  },
  {
    id: 990101,
    title: "Midnight in Monsoon",
    overview:
      "An intimate independent anthology set across a single rainy night in Mumbai, weaving together four strangers connected by an old cassette tape.",
    poster_path: null, // Demonstrates bespoke typographic poster fallback!
    backdrop_path: null,
    release_date: "2024-09-14",
    vote_average: 8.1,
    vote_count: 142,
    genre_ids: [18, 10402],
    original_language: "hi",
    runtime: 112,
    tagline: "Every city sings differently in the rain.",
    genres: [
      { id: 18, name: "Drama" },
      { id: 10402, name: "Music" },
    ],
    credits: {
      cast: [{ id: 1, name: "Aarav Mehta", character: "Kabir", profile_path: null }],
    },
    watchProviders: {
      flatrate: [{ provider_id: 175, provider_name: "MUBI", logo_path: "/fj9Y8iBowGQc97j7S2hM2A0nC0P.jpg" }],
    },
  },
  {
    id: 1396,
    media_type: "tv",
    title: "Breaking Bad",
    overview:
      "Walter White, a New Mexico chemistry teacher, is diagnosed with Stage III cancer and given a prognosis of only two years left to live. He partners with a former student to secure his family's financial future.",
    poster_path: "/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg",
    backdrop_path: "/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg",
    release_date: "2008-01-20",
    vote_average: 8.9,
    vote_count: 14500,
    genre_ids: [18, 80],
    original_language: "en",
    runtime: 47,
    number_of_seasons: 5,
    number_of_episodes: 62,
    tagline: "Change the equation.",
    genres: [
      { id: 18, name: "Drama" },
      { id: 80, name: "Crime" },
    ],
    credits: {
      cast: [
        { id: 17419, name: "Bryan Cranston", character: "Walter White", profile_path: null },
        { id: 84497, name: "Aaron Paul", character: "Jesse Pinkman", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 8, provider_name: "Netflix", logo_path: "/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg" }],
    },
  },
  {
    id: 93405,
    media_type: "tv",
    title: "Squid Game",
    original_title: "오징어 게임",
    overview:
      "Hundreds of cash-strapped players accept a strange invitation to compete in children's games. Inside, a tempting prize awaits — with deadly high stakes.",
    poster_path: "/dDlEmu3EZ0Pgg93K2SVNLCjCSvE.jpg",
    backdrop_path: "/2meX1nMdScFOoV4370rqHWKmXhY.jpg",
    release_date: "2021-09-17",
    vote_average: 7.8,
    vote_count: 14000,
    genre_ids: [10759, 9648, 18],
    original_language: "ko",
    runtime: 55,
    number_of_seasons: 2,
    number_of_episodes: 16,
    tagline: "45.6 billion won is child's play.",
    genres: [
      { id: 10759, name: "Action & Adventure" },
      { id: 9648, name: "Mystery" },
      { id: 18, name: "Drama" },
    ],
    credits: {
      cast: [
        { id: 73249, name: "Lee Jung-jae", character: "Seong Gi-hun", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 8, provider_name: "Netflix", logo_path: "/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg" }],
    },
  },
  {
    id: 84105,
    media_type: "tv",
    title: "Mirzapur",
    overview:
      "A shocking incident at a wedding procession ignites a series of events entangling the lives of two families in the lawless city of Mirzapur.",
    poster_path: "/p0qM8h3cJ0R8f3eF4eT5sF2zF7G.jpg",
    backdrop_path: null,
    release_date: "2018-11-15",
    vote_average: 8.1,
    vote_count: 350,
    genre_ids: [80, 18, 10759],
    original_language: "hi",
    runtime: 50,
    number_of_seasons: 3,
    number_of_episodes: 29,
    tagline: "Power isn't given, it's taken.",
    genres: [
      { id: 80, name: "Crime" },
      { id: 18, name: "Drama" },
    ],
    credits: {
      cast: [
        { id: 101823, name: "Pankaj Tripathi", character: "Kaleen Bhaiya", profile_path: null },
        { id: 1107964, name: "Ali Fazal", character: "Guddu Pandit", profile_path: null },
      ],
    },
    watchProviders: {
      flatrate: [{ provider_id: 119, provider_name: "Prime Video", logo_path: "/emthp39XA2YScoYL1p0sdbAH2WA.jpg" }],
    },
  },
];

export type MediaFilter = "all" | "movie" | "tv";

function filterByMediaType(
  items: MovieSummary[],
  mediaFilter: MediaFilter = "all"
): MovieSummary[] {
  if (mediaFilter === "all") return items;
  return items.filter((item) => (item.media_type ?? "movie") === mediaFilter);
}

export async function getTrendingAll(
  mediaFilter: MediaFilter = "all",
  page = 1
): Promise<MovieSummary[]> {
  const endpoint =
    mediaFilter === "movie"
      ? "/trending/movie/week"
      : mediaFilter === "tv"
      ? "/trending/tv/week"
      : "/trending/all/week";

  const data = await tmdbFetch<{ results: RawTmdbMedia[] }>(endpoint, {
    language: "en-US",
    include_adult: false,
    page,
  });

  if (data?.results?.length) {
    const normalized = data.results
      .filter((r) =>
        mediaFilter === "all"
          ? r.media_type === "movie" || r.media_type === "tv"
          : true
      )
      .map((r) =>
        normalizeTmdbItem(r, mediaFilter === "tv" ? "tv" : "movie")
      );
    return filterByMediaType(normalized, mediaFilter);
  }

  return filterByMediaType(
    FALLBACK_MOVIES.map((m) => ({ ...m, media_type: m.media_type ?? "movie" })),
    mediaFilter
  );
}

export async function getTrendingMovies(): Promise<MovieSummary[]> {
  return getTrendingAll("all");
}

export async function searchAllMedia(
  query: string,
  mediaFilter: MediaFilter = "all"
): Promise<MovieSummary[]> {
  const trimmed = query.trim();
  if (!trimmed) return getTrendingAll(mediaFilter);

  const data = await tmdbFetch<{ results: RawTmdbMedia[] }>("/search/multi", {
    query: trimmed,
    include_adult: false,
    language: "en-US",
    page: 1,
  });

  if (data?.results) {
    const filtered = data.results
      .filter((r) => r.media_type === "movie" || r.media_type === "tv")
      .map((r) => normalizeTmdbItem(r));
    return filterByMediaType(filtered, mediaFilter);
  }

  // Fallback global search across the offline catalog
  const lower = trimmed.toLowerCase();
  return filterByMediaType(
    FALLBACK_MOVIES.filter(
      (m) =>
        m.title.toLowerCase().includes(lower) ||
        m.original_title?.toLowerCase().includes(lower) ||
        m.overview.toLowerCase().includes(lower) ||
        m.genres.some((g) => g.name.toLowerCase().includes(lower))
    ).map((m) => ({ ...m, media_type: m.media_type ?? "movie" })),
    mediaFilter
  );
}

export async function searchMovies(query: string): Promise<MovieSummary[]> {
  return searchAllMedia(query, "all");
}

export async function discoverRegionalMovies(
  regionKey: string,
  mediaFilter: MediaFilter = "all"
): Promise<MovieSummary[]> {
  if (regionKey === "all") {
    return getTrendingAll(mediaFilter);
  }

  const regionLanguageMap: Record<
    string,
    { with_original_language?: string; sort_by?: string }
  > = {
    indian: { with_original_language: "hi|ta|te|ml", sort_by: "popularity.desc" },
    korean: { with_original_language: "ko", sort_by: "vote_count.desc" },
    japanese: { with_original_language: "ja", sort_by: "vote_count.desc" },
    european: { with_original_language: "fr|es|it|de", sort_by: "vote_count.desc" },
    indie: { sort_by: "vote_average.desc" },
  };

  const params = regionLanguageMap[regionKey] ?? { sort_by: "popularity.desc" };

  const fetchMovieDiscover =
    mediaFilter === "all" || mediaFilter === "movie"
      ? tmdbFetch<{ results: RawTmdbMedia[] }>("/discover/movie", {
          ...params,
          include_adult: false,
          "vote_count.gte": 100,
          page: 1,
        })
      : Promise.resolve(null);

  const fetchTvDiscover =
    mediaFilter === "all" || mediaFilter === "tv"
      ? tmdbFetch<{ results: RawTmdbMedia[] }>("/discover/tv", {
          ...params,
          include_adult: false,
          "vote_count.gte": 60,
          page: 1,
        })
      : Promise.resolve(null);

  const [movieData, tvData] = await Promise.all([fetchMovieDiscover, fetchTvDiscover]);

  const combined: MovieSummary[] = [
    ...(movieData?.results?.map((r) => normalizeTmdbItem(r, "movie")) ?? []),
    ...(tvData?.results?.map((r) => normalizeTmdbItem(r, "tv")) ?? []),
  ];

  if (combined.length > 0) {
    return combined.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0));
  }

  const base = FALLBACK_MOVIES.map((m) => ({
    ...m,
    media_type: m.media_type ?? ("movie" as const),
  }));

  let regional = base;
  if (regionKey === "indian") {
    regional = base.filter((m) =>
      ["hi", "te", "ta", "ml"].includes(m.original_language || "")
    );
  } else if (regionKey === "korean") {
    regional = base.filter((m) => m.original_language === "ko");
  } else if (regionKey === "japanese") {
    regional = base.filter((m) => m.original_language === "ja");
  } else if (regionKey === "european") {
    regional = base.filter((m) =>
      ["fr", "es", "it", "de"].includes(m.original_language || "")
    );
  } else if (regionKey === "indie") {
    regional = base.filter((m) => (m.vote_count ?? 0) < 3000);
  }

  return filterByMediaType(regional, mediaFilter);
}

interface RawTmdbDetailResponse extends RawTmdbMedia {
  runtime?: number | null;
  episode_run_time?: number[];
  number_of_seasons?: number | null;
  number_of_episodes?: number | null;
  tagline?: string;
  genres?: Genre[];
}

export async function getMovieDetails(
  id: number,
  region: "IN" | "US" | "GB" | "GLOBAL" = "US",
  mediaType: MediaType = "movie"
): Promise<MovieDetails | null> {
  const prefix = mediaType === "tv" ? `/tv/${id}` : `/movie/${id}`;

  const [details, credits, providers] = await Promise.all([
    tmdbFetch<RawTmdbDetailResponse>(prefix, { language: "en-US" }),
    tmdbFetch<{
      cast: CastMember[];
      crew: Array<{ id: number; name: string; job: string }>;
    }>(`${prefix}/credits`),
    tmdbFetch<{ results: Record<string, WatchProvidersResult> }>(
      `${prefix}/watch/providers`
    ),
  ]);

  if (details) {
    const normalized = normalizeTmdbItem(details, mediaType);
    const results = providers?.results;
    const providerRegion =
      region !== "GLOBAL" && results?.[region]
        ? results[region]
        : results?.US || results?.IN || results?.GB || null;

    return {
      ...normalized,
      media_type: mediaType,
      runtime:
        details.runtime ??
        (details.episode_run_time?.length ? details.episode_run_time[0] : null),
      number_of_seasons: details.number_of_seasons ?? null,
      number_of_episodes: details.number_of_episodes ?? null,
      tagline: details.tagline,
      genres: details.genres || [],
      credits: credits
        ? { cast: credits.cast.slice(0, 14), crew: credits.crew }
        : undefined,
      watchProviders: providerRegion,
    };
  }

  return (
    FALLBACK_MOVIES.find(
      (m) => m.id === id && (m.media_type ?? "movie") === mediaType
    ) ??
    FALLBACK_MOVIES.find((m) => m.id === id) ??
    FALLBACK_MOVIES[0]
  );
}
