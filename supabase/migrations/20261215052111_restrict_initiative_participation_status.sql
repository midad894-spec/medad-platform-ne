-- Participants may join a published initiative for themselves only.
-- The client cannot mark its own participation as completed or otherwise change its state.
DROP POLICY IF EXISTS "الانضمام للمبادرات المنشورة" ON public.initiative_participations;
CREATE POLICY "الانضمام للمبادرات المنشورة"
ON public.initiative_participations
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND status = 'active'
  AND EXISTS (
    SELECT 1
    FROM public.initiatives i
    WHERE i.id = initiative_participations.initiative_id
      AND i.status = 'published'
  )
);
