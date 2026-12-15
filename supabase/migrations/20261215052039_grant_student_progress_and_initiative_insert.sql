-- Grant only the authenticated operations used by the student lesson and initiative flows.
-- RLS remains the authority for which rows each student may access.
GRANT SELECT, INSERT, UPDATE ON TABLE public.lesson_progress TO authenticated;
GRANT INSERT ON TABLE public.initiative_participations TO authenticated;
