-- Ensure a daily log belongs to the participant's own initiative and falls within its configured date window.
DROP POLICY IF EXISTS "initiative logs own insert" ON public.initiative_daily_logs;
CREATE POLICY "initiative logs own insert"
ON public.initiative_daily_logs
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1
    FROM public.initiative_participations AS p
    WHERE p.id = initiative_daily_logs.participation_id
      AND p.user_id = (SELECT auth.uid())
      AND p.initiative_id = initiative_daily_logs.initiative_id
      AND p.status = 'active'
  )
  AND EXISTS (
    SELECT 1
    FROM public.initiatives AS i
    WHERE i.id = initiative_daily_logs.initiative_id
      AND i.tracking_enabled = true
      AND (i.start_date IS NULL OR initiative_daily_logs.log_date >= i.start_date)
      AND (i.end_date IS NULL OR initiative_daily_logs.log_date <= i.end_date)
  )
);

DROP POLICY IF EXISTS "initiative logs own update" ON public.initiative_daily_logs;
CREATE POLICY "initiative logs own update"
ON public.initiative_daily_logs
FOR UPDATE
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1
    FROM public.initiative_participations AS p
    JOIN public.initiatives AS i ON i.id = p.initiative_id
    WHERE p.id = initiative_daily_logs.participation_id
      AND p.user_id = (SELECT auth.uid())
      AND p.initiative_id = initiative_daily_logs.initiative_id
      AND i.tracking_enabled = true
      AND (i.start_date IS NULL OR initiative_daily_logs.log_date >= i.start_date)
      AND (i.end_date IS NULL OR initiative_daily_logs.log_date <= i.end_date)
  )
);
