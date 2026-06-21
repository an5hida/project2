/*
# Burrow Content Tables — pets, snaps, messages, reactions, room_items, memories, notifications

Creates all the content tables that belong to a burrow and are scoped by burrow membership.
These reference `burrow_members` (created in the prior migration) in their RLS policies, so
they must come after burrow_members exists.

## Tables Created

1. `pets` — the shared pet, one per burrow (unique burrow_id).
2. `snaps` — daily snap posts (expire in 24h, tracked by expires_in_min).
3. `messages` — group chat messages (text/sticker/gif/voice/image).
4. `reactions` — reactions on messages (unique per user+emoji+message).
5. `room_items` — furniture placed in rooms (x/y position, w/h grid size).
6. `memories` — archived shared moments (pinnable, categorized).
7. `notifications` — in-app notifications (per-user or burrow-wide).

## RLS pattern (membership-scoped)

SELECT/INSERT/UPDATE/DELETE are gated by a subquery:
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_id = <row>.burrow_id AND user_id = auth.uid())

Author-scoped exceptions (snaps/messages update/delete restricted to author_id = auth.uid()).

## Realtime

All seven tables are added to the supabase_realtime publication so the frontend can subscribe
and get instant updates for chat, snaps, reactions, room edits, pet state, and notifications.

## Indexes

Indexes on burrow_id and created_at columns for the hot read paths (snap wall, chat scroll,
room item lookup, reaction lookup by message).
*/

-- ============== pets ==============
CREATE TABLE IF NOT EXISTS pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  burrow_id uuid NOT NULL UNIQUE REFERENCES burrows(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Mochi',
  species text NOT NULL DEFAULT 'Pixel Bun',
  mood text NOT NULL DEFAULT 'happy',
  level int NOT NULL DEFAULT 1,
  xp int NOT NULL DEFAULT 0,
  xp_to_next int NOT NULL DEFAULT 1000,
  happiness int NOT NULL DEFAULT 80,
  fullness int NOT NULL DEFAULT 60,
  energy int NOT NULL DEFAULT 70,
  cleanliness int NOT NULL DEFAULT 90,
  last_fed_at timestamptz,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE pets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pets_select_members" ON pets;
CREATE POLICY "pets_select_members"
ON pets FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = pets.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "pets_insert_members" ON pets;
CREATE POLICY "pets_insert_members"
ON pets FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = pets.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "pets_update_members" ON pets;
CREATE POLICY "pets_update_members"
ON pets FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = pets.burrow_id AND burrow_members.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = pets.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "pets_delete_owner" ON pets;
CREATE POLICY "pets_delete_owner"
ON pets FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrows WHERE burrows.id = pets.burrow_id AND burrows.owner_id = auth.uid())
);

-- ============== snaps ==============
CREATE TABLE IF NOT EXISTS snaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  burrow_id uuid NOT NULL REFERENCES burrows(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  caption text,
  image_url text,
  sticker text DEFAULT '✨',
  mood_id text,
  expires_in_min int NOT NULL DEFAULT 1440,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE snaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "snaps_select_members" ON snaps;
CREATE POLICY "snaps_select_members"
ON snaps FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = snaps.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "snaps_insert_members" ON snaps;
CREATE POLICY "snaps_insert_members"
ON snaps FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = snaps.burrow_id AND burrow_members.user_id = auth.uid())
  AND author_id = auth.uid()
);

DROP POLICY IF EXISTS "snaps_update_author" ON snaps;
CREATE POLICY "snaps_update_author"
ON snaps FOR UPDATE
TO authenticated
USING (author_id = auth.uid())
WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "snaps_delete_author" ON snaps;
CREATE POLICY "snaps_delete_author"
ON snaps FOR DELETE
TO authenticated
USING (author_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_snaps_burrow_created ON snaps (burrow_id, created_at DESC);

-- ============== messages ==============
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  burrow_id uuid NOT NULL REFERENCES burrows(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  text text,
  type text NOT NULL DEFAULT 'text',
  media text,
  duration text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "messages_select_members" ON messages;
CREATE POLICY "messages_select_members"
ON messages FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = messages.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "messages_insert_members" ON messages;
CREATE POLICY "messages_insert_members"
ON messages FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = messages.burrow_id AND burrow_members.user_id = auth.uid())
  AND author_id = auth.uid()
);

DROP POLICY IF EXISTS "messages_update_author" ON messages;
CREATE POLICY "messages_update_author"
ON messages FOR UPDATE
TO authenticated
USING (author_id = auth.uid())
WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "messages_delete_author" ON messages;
CREATE POLICY "messages_delete_author"
ON messages FOR DELETE
TO authenticated
USING (author_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_messages_burrow_created ON messages (burrow_id, created_at ASC);

-- ============== reactions ==============
CREATE TABLE IF NOT EXISTS reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (message_id, user_id, emoji)
);

ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reactions_select_members" ON reactions;
CREATE POLICY "reactions_select_members"
ON reactions FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM messages
    JOIN burrow_members ON burrow_members.burrow_id = messages.burrow_id
    WHERE messages.id = reactions.message_id AND burrow_members.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "reactions_insert_members" ON reactions;
CREATE POLICY "reactions_insert_members"
ON reactions FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM messages
    JOIN burrow_members ON burrow_members.burrow_id = messages.burrow_id
    WHERE messages.id = reactions.message_id AND burrow_members.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "reactions_delete_self" ON reactions;
CREATE POLICY "reactions_delete_self"
ON reactions FOR DELETE
TO authenticated
USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_reactions_message ON reactions (message_id);

-- ============== room_items ==============
CREATE TABLE IF NOT EXISTS room_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  burrow_id uuid NOT NULL REFERENCES burrows(id) ON DELETE CASCADE,
  room_id text NOT NULL DEFAULT 'r-1',
  icon text NOT NULL,
  label text NOT NULL,
  x numeric NOT NULL DEFAULT 40,
  y numeric NOT NULL DEFAULT 40,
  w int NOT NULL DEFAULT 1,
  h int NOT NULL DEFAULT 2,
  color text DEFAULT 'p-cream',
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE room_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "room_items_select_members" ON room_items;
CREATE POLICY "room_items_select_members"
ON room_items FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = room_items.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "room_items_insert_members" ON room_items;
CREATE POLICY "room_items_insert_members"
ON room_items FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = room_items.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "room_items_update_members" ON room_items;
CREATE POLICY "room_items_update_members"
ON room_items FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = room_items.burrow_id AND burrow_members.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = room_items.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "room_items_delete_members" ON room_items;
CREATE POLICY "room_items_delete_members"
ON room_items FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = room_items.burrow_id AND burrow_members.user_id = auth.uid())
);

CREATE INDEX IF NOT EXISTS idx_room_items_burrow_room ON room_items (burrow_id, room_id);

-- ============== memories ==============
CREATE TABLE IF NOT EXISTS memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  burrow_id uuid NOT NULL REFERENCES burrows(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  image_url text,
  category text NOT NULL DEFAULT 'photo',
  date text NOT NULL,
  pinned boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE memories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "memories_select_members" ON memories;
CREATE POLICY "memories_select_members"
ON memories FOR SELECT
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = memories.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "memories_insert_members" ON memories;
CREATE POLICY "memories_insert_members"
ON memories FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = memories.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "memories_update_members" ON memories;
CREATE POLICY "memories_update_members"
ON memories FOR UPDATE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = memories.burrow_id AND burrow_members.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = memories.burrow_id AND burrow_members.user_id = auth.uid())
);

DROP POLICY IF EXISTS "memories_delete_members" ON memories;
CREATE POLICY "memories_delete_members"
ON memories FOR DELETE
TO authenticated
USING (
  EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = memories.burrow_id AND burrow_members.user_id = auth.uid())
);

-- ============== notifications ==============
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  burrow_id uuid REFERENCES burrows(id) ON DELETE CASCADE,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'system',
  title text NOT NULL,
  body text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_self_or_burrow" ON notifications;
CREATE POLICY "notifications_select_self_or_burrow"
ON notifications FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR (user_id IS NULL AND EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = notifications.burrow_id AND burrow_members.user_id = auth.uid()))
);

DROP POLICY IF EXISTS "notifications_insert_members" ON notifications;
CREATE POLICY "notifications_insert_members"
ON notifications FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  OR (user_id IS NULL AND EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = notifications.burrow_id AND burrow_members.user_id = auth.uid()))
);

DROP POLICY IF EXISTS "notifications_update_self" ON notifications;
CREATE POLICY "notifications_update_self"
ON notifications FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_delete_self" ON notifications;
CREATE POLICY "notifications_delete_self"
ON notifications FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- ============== Realtime publication ==============
ALTER PUBLICATION supabase_realtime ADD TABLE pets;
ALTER PUBLICATION supabase_realtime ADD TABLE snaps;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE room_items;
ALTER PUBLICATION supabase_realtime ADD TABLE memories;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- ============== Helper function ==============
CREATE OR REPLACE FUNCTION is_burrow_member(b_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM burrow_members
    WHERE burrow_id = b_id AND user_id = auth.uid()
  );
$$;
