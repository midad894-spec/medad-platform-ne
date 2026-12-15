-- Keep public course visibility and self-enrollment aligned with the published state.
-- Prevent direct Supabase inserts from bypassing the enrollment_open switch.
DROP POLICY IF EXISTS "عرض الدورات المنشورة" ON public.courses;
CREATE POLICY "عرض الدورات المنشورة"
ON public.courses
FOR SELECT
TO anon, authenticated
USING (published = true OR (SELECT public.is_admin()));

DROP POLICY IF EXISTS "التسجيل في الدورات المنشورة" ON public.enrollments;
CREATE POLICY "التسجيل في الدورات المنشورة"
ON public.enrollments
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND student_id = (SELECT auth.uid())
  AND status = 'active'
  AND EXISTS (
    SELECT 1
    FROM public.courses c
    WHERE c.id = enrollments.course_id
      AND c.published = true
      AND c.status = 'published'
      AND c.enrollment_open = true
  )
);
