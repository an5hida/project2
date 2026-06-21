/*
# Snap Storage Bucket Policies

Enables RLS policies on the `snaps` storage bucket so:
- Authenticated users can upload snap images to a path under their user id.
- Anyone (public) can read snaps since the bucket is public.
- Only the uploader can delete/update their own snaps.

Paths use `{user_id}/{filename}.jpg` so policies can scope by owner.
*/

-- Allow public read (bucket is public, but make policy explicit).
DROP POLICY IF EXISTS "snaps_public_read" ON storage.objects;
CREATE POLICY "snaps_public_read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'snaps');

-- Allow authenticated users to insert objects under their own user_id path.
DROP POLICY IF EXISTS "snaps_insert_own" ON storage.objects;
CREATE POLICY "snaps_insert_own"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'snaps'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow the uploader to update their own snap objects.
DROP POLICY IF EXISTS "snaps_update_own" ON storage.objects;
CREATE POLICY "snaps_update_own"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'snaps'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'snaps'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow the uploader to delete their own snap objects.
DROP POLICY IF EXISTS "snaps_delete_own" ON storage.objects;
CREATE POLICY "snaps_delete_own"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'snaps'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
