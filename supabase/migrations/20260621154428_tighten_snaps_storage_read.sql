/*
# Tighten snaps SELECT policy to authenticated-only

The original `snaps_public_read` policy allowed `TO public` (any role, including anon)
to SELECT from the `snaps` storage bucket. While the bucket is public so image URLs
resolve without auth headers (snaps are shared within a burrow), the listing of the
bucket should still require authentication — anonymous users should not be able to
enumerate every snap image in the project.

## Changes
- Drop the `snaps_public_read` policy (TO public).
- Re-create it as `snaps_read_authenticated` restricted to `TO authenticated`.
  Authenticated users can still read any snap (the bucket is public for direct
  URL access), but anon-key clients can no longer list bucket contents.

## Notes
- Direct image URL access (e.g. fetching https://.../snaps/.../photo.jpg) still
  works without auth because the bucket is marked `public=true`. That is the
  intended behavior: snaps are shared friend-to-friend and embedded in <img> tags.
- This policy closes the "list everything in the bucket" hole while preserving
  the "view a snap someone shared with you" flow.
*/

DROP POLICY IF EXISTS "snaps_public_read" ON storage.objects;
DROP POLICY IF EXISTS "snaps_read_authenticated" ON storage.objects;

CREATE POLICY "snaps_read_authenticated"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'snaps');
