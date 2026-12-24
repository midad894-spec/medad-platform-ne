-- Keep library files private until their resource row is published.
UPDATE storage.buckets
SET public = false
WHERE id = 'medad-library';

CREATE POLICY "Public can read only published library files"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (
  bucket_id = 'medad-library'
  AND EXISTS (
    SELECT 1
    FROM public.library_resources lr
    WHERE lr.storage_path = objects.name
      AND lr.is_published = true
  )
);

CREATE POLICY "Library staff can read all library files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'medad-library'
  AND (public.is_admin() OR public.has_staff_permission('manage_operations'))
);
