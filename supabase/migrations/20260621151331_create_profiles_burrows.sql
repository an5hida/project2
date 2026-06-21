/*
# Burrow Foundation — profiles + burrows (no member reference in policies yet)

Creates the two leaf tables with self/owner-only RLS. burrow_members is added in the
next migration, then membership-based SELECT policies can be added safely.

## Tables
1. `profiles` — public user profile linked to auth.users.
2. `burrows` — a friend-group burrow with an invite_code.

## RLS
- profiles: read/insert/update self only.
- burrows: insert/update/delete owner only; SELECT owner only for now (expanded in next migration).
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  username text UNIQUE,
  display_name text,
  avatar_token text DEFAULT 'avatar-sprout',
  color text DEFAULT 'p-mint',
  status text DEFAULT 'just joined the burrow',
  mood_id text,
  is_online boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_read_self" ON profiles;
CREATE POLICY "profiles_read_self"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_self" ON profiles;
CREATE POLICY "profiles_insert_self"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_self" ON profiles;
CREATE POLICY "profiles_update_self"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE TABLE IF NOT EXISTS burrows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  invite_code text UNIQUE NOT NULL,
  founded_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE burrows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "burrows_select_owner" ON burrows;
CREATE POLICY "burrows_select_owner"
ON burrows FOR SELECT
TO authenticated
USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "burrows_insert_owner" ON burrows;
CREATE POLICY "burrows_insert_owner"
ON burrows FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "burrows_update_owner" ON burrows;
CREATE POLICY "burrows_update_owner"
ON burrows FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "burrows_delete_owner" ON burrows;
CREATE POLICY "burrows_delete_owner"
ON burrows FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);

ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE burrows;
