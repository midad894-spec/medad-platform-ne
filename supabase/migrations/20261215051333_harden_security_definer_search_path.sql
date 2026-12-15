-- Restrict name resolution inside SECURITY DEFINER functions.
-- All referenced application tables are schema-qualified; this preserves their
-- existing behavior and EXECUTE grants while preventing public-schema shadowing.
ALTER FUNCTION public.verify_certificate(uuid) SET search_path = '';
ALTER FUNCTION public.complete_my_task(uuid) SET search_path = '';
ALTER FUNCTION public.get_my_course_progress() SET search_path = '';
ALTER FUNCTION public.get_quiz_questions(uuid) SET search_path = '';
ALTER FUNCTION public.issue_certificate_if_eligible(uuid) SET search_path = '';
ALTER FUNCTION public.submit_quiz_attempt(uuid, jsonb) SET search_path = '';
ALTER FUNCTION public.update_challenge_progress(uuid, integer) SET search_path = '';
