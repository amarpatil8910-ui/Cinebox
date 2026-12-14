-- ============================================================================
-- Cinesay PostgreSQL + Supabase Realtime Schema
-- Run this script in your Supabase SQL Editor to enable live persistence,
-- authentication hooks, Row Level Security (RLS), and Realtime chat/stories.
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  bio TEXT DEFAULT '',
  favorite_genres TEXT[] DEFAULT ARRAY[]::TEXT[],
  favorites JSONB NOT NULL DEFAULT '[]'::JSONB,
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  story_visibility TEXT NOT NULL DEFAULT 'friends' CHECK (story_visibility IN ('everyone', 'friends', 'close_friends')),
  dm_permission TEXT NOT NULL DEFAULT 'friends' CHECK (dm_permission IN ('friends', 'anyone')),
  default_spoiler_protection BOOLEAN NOT NULL DEFAULT TRUE,
  streaming_region TEXT NOT NULL DEFAULT 'IN' CHECK (streaming_region IN ('IN', 'US', 'GB', 'GLOBAL')),
  notification_prefs JSONB NOT NULL DEFAULT '{"newFollowers":true,"directChats":true,"storyReplies":true,"reviewLikes":false}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migrations if profiles table already exists
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS favorite_genres TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE public.profiles ALTER COLUMN favorite_genres SET DEFAULT ARRAY[]::TEXT[];
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS favorites JSONB NOT NULL DEFAULT '[]'::JSONB;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_private BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS story_visibility TEXT NOT NULL DEFAULT 'friends';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS dm_permission TEXT NOT NULL DEFAULT 'friends';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS default_spoiler_protection BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS streaming_region TEXT NOT NULL DEFAULT 'IN';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS notification_prefs JSONB NOT NULL DEFAULT '{"newFollowers":true,"directChats":true,"storyReplies":true,"reviewLikes":false}'::JSONB;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '';
UPDATE public.profiles SET full_name = display_name WHERE full_name = '';

-- Automatically create a profile when a new user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, display_name, full_name, avatar_url)
  VALUES (
    NEW.id,
    LOWER(REGEXP_REPLACE(
      COALESCE(
        NULLIF(NEW.raw_user_meta_data->>'username', ''),
        SPLIT_PART(NEW.email, '@', 1)
      ),
      '[^a-zA-Z0-9_]', '_', 'g'
    )),
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'display_name', ''),
      NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
      NULLIF(NEW.raw_user_meta_data->>'name', ''),
      SPLIT_PART(NEW.email, '@', 1)
    ),
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
      NULLIF(NEW.raw_user_meta_data->>'display_name', ''),
      NULLIF(NEW.raw_user_meta_data->>'name', ''),
      SPLIT_PART(NEW.email, '@', 1)
    ),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. FRIENDSHIPS (Following / Followers)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.friendships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS idx_friendships_follower ON public.friendships(follower_id);
CREATE INDEX IF NOT EXISTS idx_friendships_following ON public.friendships(following_id);

-- ----------------------------------------------------------------------------
-- 2B. FOLLOWS (Three-State Follow Request System for DM Gating)
-- This table doubles as the friend-request table:
--   INSERT (follower_id = sender, following_id = receiver, status = 'pending')
--     => a friend/follow request the receiver sees as incoming.
--   UPDATE status = 'accepted' (single row) => the receiver has accepted
--     the sender as a follower; DECLINE deletes the pending row.
--   Follower/following counts derive from accepted rows only.
-- The public.friendships table mirrors accepted outgoing follows.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_follower_status ON public.follows(follower_id, status);
CREATE INDEX IF NOT EXISTS idx_follows_following_status ON public.follows(following_id, status);

-- ----------------------------------------------------------------------------
-- 2C. NOTIFICATIONS (Follow Requests & Accepts)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('follow_request', 'follow_accepted')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON public.notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read);

-- ----------------------------------------------------------------------------
-- 3. REVIEWS & FILM LOGS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tmdb_movie_id INTEGER NOT NULL,
  movie_title TEXT NOT NULL,
  movie_poster_path TEXT,
  movie_backdrop_path TEXT,
  movie_release_date TEXT,
  movie_vote_average NUMERIC(3, 1) DEFAULT 0,
  movie_genre_ids INTEGER[] DEFAULT ARRAY[]::INTEGER[],
  rating NUMERIC(2, 1) NOT NULL CHECK (rating >= 0.5 AND rating <= 5.0),
  tags JSONB NOT NULL DEFAULT '{}'::JSONB, -- e.g. {"acting": 5, "plot": 4, "visuals": 5, "soundtrack": 4}
  review_text TEXT DEFAULT '',
  watched_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_rewatch BOOLEAN NOT NULL DEFAULT FALSE,
  has_spoiler BOOLEAN NOT NULL DEFAULT FALSE,
  likes_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_user_created ON public.reviews(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_movie ON public.reviews(tmdb_movie_id);

CREATE TABLE IF NOT EXISTS public.review_likes (
  review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (review_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.review_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. WATCHLIST
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.watchlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tmdb_movie_id INTEGER NOT NULL,
  movie_title TEXT NOT NULL,
  movie_poster_path TEXT,
  movie_backdrop_path TEXT,
  movie_release_date TEXT,
  movie_vote_average NUMERIC(3, 1) DEFAULT 0,
  movie_overview TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, tmdb_movie_id)
);

CREATE INDEX IF NOT EXISTS idx_watchlist_user ON public.watchlist(user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 5. CUSTOM MOVIE LISTS
-- ----------------------------------------------------------------------------
-- Migrate projects created with the old `lists` table name
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'lists'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'custom_lists'
  ) THEN
    ALTER TABLE public.lists RENAME TO custom_lists;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.custom_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  is_ranked BOOLEAN NOT NULL DEFAULT TRUE,
  movies JSONB NOT NULL DEFAULT '[]'::JSONB, -- ordered array of MovieSummary objects
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_custom_lists_user ON public.custom_lists(user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. 24-HOUR "WATCHING NOW" STORIES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tmdb_movie_id INTEGER NOT NULL,
  movie_title TEXT NOT NULL,
  movie_poster_path TEXT,
  movie_backdrop_path TEXT,
  movie_release_date TEXT,
  movie_vote_average NUMERIC(3, 1) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Watching Now' CHECK (status IN ('Watching Now', 'In Theaters', 'Rewatching')),
  caption TEXT DEFAULT '',
  emoji TEXT DEFAULT '🍿',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours')
);

CREATE INDEX IF NOT EXISTS idx_stories_expires ON public.stories(expires_at DESC);

-- Active 24-hour stories helper view
CREATE OR REPLACE VIEW public.active_stories AS
SELECT *
FROM public.stories
WHERE expires_at > NOW();

-- ----------------------------------------------------------------------------
-- 7. REAL-TIME 1-ON-1 CHAT MESSAGES (WITH SPOILER MASK & SHARED MOVIE CARD)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL DEFAULT '',
  is_spoiler BOOLEAN NOT NULL DEFAULT FALSE,
  shared_movie JSONB, -- {"id": 123, "title": "...", "poster_path": "...", "release_date": "...", "vote_average": 8.4}
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_pair ON public.messages(sender_id, receiver_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON public.messages(receiver_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles: public read, owner update
CREATE POLICY "Profiles are viewable by everyone"
  ON public.profiles FOR SELECT USING (TRUE);
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Friendships: public read, follower manages own follows
CREATE POLICY "Friendships are viewable by everyone"
  ON public.friendships FOR SELECT USING (TRUE);
CREATE POLICY "Users can follow others"
  ON public.friendships FOR INSERT WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Users can unfollow others"
  ON public.friendships FOR DELETE USING (auth.uid() = follower_id);

-- Follows (Three-State Follow Request System for DM Gating)
-- Public SELECT so users can discover each other, see follow status,
-- and follower/following counts on public profiles.
DROP POLICY IF EXISTS "Follows are viewable by participants or when accepted" ON public.follows;
DROP POLICY IF EXISTS "Follows are viewable by everyone" ON public.follows;
CREATE POLICY "Follows are viewable by everyone"
  ON public.follows FOR SELECT
  USING (TRUE);
CREATE POLICY "Users can send follow requests"
  ON public.follows FOR INSERT
  WITH CHECK (auth.uid() = follower_id);
CREATE POLICY "Participants can update follow request status"
  ON public.follows FOR UPDATE
  USING (auth.uid() = following_id OR auth.uid() = follower_id);
CREATE POLICY "Participants can delete follow relationships"
  ON public.follows FOR DELETE
  USING (auth.uid() = follower_id OR auth.uid() = following_id);

-- Notifications: private to the recipient; actors create, recipient reads
DROP POLICY IF EXISTS "Users can read own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can create notifications for others" ON public.notifications;
DROP POLICY IF EXISTS "Recipients can mark notifications read" ON public.notifications;
DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can read own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can create notifications for others"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() = actor_id);
CREATE POLICY "Recipients can mark notifications read"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own notifications"
  ON public.notifications FOR DELETE
  USING (auth.uid() = user_id OR auth.uid() = actor_id);

-- Reviews: public read, owner CRUD
CREATE POLICY "Reviews are viewable by everyone"
  ON public.reviews FOR SELECT USING (TRUE);
CREATE POLICY "Users can create own reviews"
  ON public.reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reviews"
  ON public.reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own reviews"
  ON public.reviews FOR DELETE USING (auth.uid() = user_id);

-- Review Likes & Comments
CREATE POLICY "Likes are viewable by everyone"
  ON public.review_likes FOR SELECT USING (TRUE);
CREATE POLICY "Users can toggle own likes"
  ON public.review_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove own likes"
  ON public.review_likes FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Comments are viewable by everyone"
  ON public.review_comments FOR SELECT USING (TRUE);
CREATE POLICY "Users can post comments"
  ON public.review_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments"
  ON public.review_comments FOR DELETE USING (auth.uid() = user_id);

-- Watchlist: public read (for profile/taste match), owner CRUD
CREATE POLICY "Watchlists are viewable by everyone"
  ON public.watchlist FOR SELECT USING (TRUE);
CREATE POLICY "Users can manage own watchlist"
  ON public.watchlist FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Lists: public read, owner CRUD
DROP POLICY IF EXISTS "Lists are viewable by everyone" ON public.custom_lists;
DROP POLICY IF EXISTS "Users can manage own lists" ON public.custom_lists;
CREATE POLICY "Lists are viewable by everyone"
  ON public.custom_lists FOR SELECT USING (TRUE);
CREATE POLICY "Users can manage own lists"
  ON public.custom_lists FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Stories: only active 24h stories visible to everyone, owner insert/delete
CREATE POLICY "Active 24h stories are viewable by everyone"
  ON public.stories FOR SELECT USING (expires_at > NOW());
CREATE POLICY "Users can post own stories"
  ON public.stories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own stories"
  ON public.stories FOR DELETE USING (auth.uid() = user_id);

-- Messages: strictly private to sender & receiver; DMs require accepted follow status
CREATE POLICY "Users can read their own conversations"
  ON public.messages FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can send messages as themselves"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1
      FROM public.follows f
      WHERE f.follower_id = auth.uid()
        AND f.following_id = receiver_id
        AND f.status = 'accepted'
    )
  );
CREATE POLICY "Recipients can mark messages read"
  ON public.messages FOR UPDATE
  USING (auth.uid() = receiver_id);

-- ----------------------------------------------------------------------------
-- 8B. BLOCKED USERS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blocked_users (
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);

ALTER TABLE public.blocked_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own block list"
  ON public.blocked_users FOR ALL
  USING (auth.uid() = blocker_id)
  WITH CHECK (auth.uid() = blocker_id);

-- ----------------------------------------------------------------------------
-- 8C. AVATARS STORAGE BUCKET & POLICIES
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Avatar images are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

-- ----------------------------------------------------------------------------
-- 8D. TABLE GRANTS
-- ----------------------------------------------------------------------------
-- Signed-in users can read/write their social graph and content;
-- anonymous visitors get read-only discovery on public tables.
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.profiles, public.friendships, public.follows,
     public.reviews, public.review_likes, public.review_comments,
     public.watchlist, public.custom_lists, public.stories,
     public.messages, public.blocked_users, public.notifications
  TO authenticated;

GRANT SELECT
  ON public.profiles, public.friendships, public.follows,
     public.reviews, public.review_likes, public.review_comments,
     public.watchlist, public.custom_lists, public.stories
  TO anon;

-- ----------------------------------------------------------------------------
-- 9. ENABLE SUPABASE REALTIME
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'stories'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.stories;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'reviews'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.reviews;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'follows'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.follows;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;
