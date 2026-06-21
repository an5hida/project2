/*
# Burrow Members — join table + expanded membership SELECT policies

Creates `burrow_members` (the join between profiles and burrows) and expands the SELECT
policies on `profiles` and `burrows` so that members of a shared burrow can read each other's
data. Until this point only self/owner reads were allowed.

## Tables
- `burrow_members` (burrow_id, user_id, role, pet_role, joined_at, UNIQUE burrow+user)

## RLS
- burrow_members: full CRUD scoped to self or burrow owner.
- profiles SELECT: expanded to include any user who shares a burrow membership with the profile owner.
- burrows SELECT: expanded to include any existing member of the burrow.

## Notes
- Self-join is allowed (a user inserts their own membership row when accepting an invite), as is
  owner-adding-others.
- Role defaults to 'member'; the owner is inserted as 'owner' by the client at burrow creation.
*/

CREATE TABLE IF NOT EXISTS burrow_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  burrow_id uuid NOT NULL REFERENCES burrows(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member',
  pet_role text,
  joined_at timestamptz DEFAULT now(),
  UNIQUE (burrow_id, user_id)
);

ALTER TABLE burrow_members ENABLE ROW LEVEL SECURITY;

-- SELECT: own row, any same-burrow member, or the burrow owner.
DROP POLICY IF EXISTS "members_select_self_or_burrow" ON burrow_members;
CREATE POLICY "members_select_self_or_burrow"
ON burrow_members FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM burrow_members bm2
    WHERE bm2.burrow_id = burrow_members.burrow_id AND bm2.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM burrows WHERE burrows.id = burrow_members.burrow_id AND burrows.owner_id = auth.uid()
  )
);

-- INSERT: self-join OR owner adds others.
DROP POLICY IF EXISTS "members_insert_self_or_owner" ON burrow_members;
CREATE POLICY "members_insert_self_or_owner"
ON burrow_members FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM burrows WHERE burrows.id = burrow_members.burrow_id AND burrows.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "members_update_self_or_owner" ON burrow_members;
CREATE POLICY "members_update_self_or_owner"
ON burrow_members FOR UPDATE
TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM burrows WHERE burrows.id = burrow_members.burrow_id AND burrows.owner_id = auth.uid())
)
WITH CHECK (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM burrows WHERE burrows.id = burrow_members.burrow_id AND burrows.owner_id = auth.uid())
);

DROP POLICY IF EXISTS "members_delete_self_or_owner" ON burrow_members;
CREATE POLICY "members_delete_self_or_owner"
ON burrow_members FOR DELETE
TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (SELECT 1 FROM burrows WHERE burrows.id = burrow_members.burrow_id AND burrows.owner_id = auth.uid())
);

CREATE INDEX IF NOT EXISTS idx_burrow_members_user ON burrow_members (user_id);
CREATE INDEX IF NOT EXISTS idx_burrow_members_burrow ON burrow_members (burrow_id);

-- ============== Expand profiles SELECT to include burrow-mates ==============
-- Replace the self-only read policy with one that also lets you see profiles of users who
-- share a burrow with you.
DROP POLICY IF EXISTS "profiles_read_self" ON profiles;
DROP POLICY IF EXISTS "profiles_read_self_and_burrow" ON profiles;
CREATE POLICY "profiles_read_self_and_burrow"
ON profiles FOR SELECT
TO authenticated
USING (
  auth.uid() = id
  OR EXISTS (
    SELECT 1
    FROM burrow_members mine
    JOIN burrow_members theirs
      ON theirs.burrow_id = mine.burrow_id
    WHERE mine.user_id = auth.uid() AND theirs.user_id = profiles.id
  )
);

-- ============== Expand burrows SELECT to include members ==============
DROP POLICY IF EXISTS "burrows_select_owner" ON burrows;
DROP POLICY IF EXISTS "burrows_select_owner_or_member" ON burrows;
CREATE POLICY "burrows_select_owner_or_member"
ON burrows FOR SELECT
TO authenticated
USING (
  owner_id = auth.uid()
  OR EXISTS (SELECT 1 FROM burrow_members WHERE burrow_members.burrow_id = burrows.id AND burrow_members.user_id = auth.uid())
);

ALTER PUBLICATION supabase_realtime ADD TABLE burrow_members;
