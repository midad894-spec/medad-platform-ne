-- Tighten public RPC access and prevent lesson metadata disclosure.
-- This migration is applied to the Medad Supabase project as version 20261224212810.

CREATE OR REPLACE FUNCTION public.get_course_lesson_outline(p_course_id uuid)
RETURNS TABLE(id uuid, module_id uuid, title text, sort_order integer, is_preview boolean, release_at timestamp with time zone)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT l.id, l.module_id, l.title, l.sort_order, l.is_preview, l.release_at
  FROM public.lessons l
  JOIN public.courses c ON c.id = l.course_id
  WHERE l.course_id = p_course_id
    AND c.published = true
    AND (
      coalesce(l.is_preview, false) = true
      OR EXISTS (
        SELECT 1
        FROM public.enrollments e
        WHERE e.course_id = p_course_id
          AND (e.user_id = (SELECT auth.uid()) OR e.student_id = (SELECT auth.uid()))
          AND e.status IN ('active', 'completed')
      )
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'admin'
      )
    )
  ORDER BY l.sort_order, l.created_at;
$function$;

CREATE OR REPLACE FUNCTION public.get_lesson_release_info(p_lesson_id uuid)
RETURNS TABLE(course_id uuid, course_title text, module_title text, lesson_title text, release_at timestamp with time zone, is_preview boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT l.course_id, c.title, m.title, l.title, l.release_at, l.is_preview
  FROM public.lessons l
  JOIN public.courses c ON c.id = l.course_id
  LEFT JOIN public.course_modules m ON m.id = l.module_id
  WHERE l.id = p_lesson_id
    AND c.published = true
    AND (
      coalesce(l.is_preview, false) = true
      OR EXISTS (
        SELECT 1
        FROM public.enrollments e
        WHERE e.course_id = l.course_id
          AND (e.user_id = (SELECT auth.uid()) OR e.student_id = (SELECT auth.uid()))
          AND e.status IN ('active', 'completed')
      )
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'admin'
      )
    )
  LIMIT 1;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_quiz_questions(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_quiz_questions(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.log_task_status_update() FROM PUBLIC, anon, authenticated;
