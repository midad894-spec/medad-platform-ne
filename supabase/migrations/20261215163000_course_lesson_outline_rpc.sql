-- Public course outlines contain titles and release times only; media and lesson body remain protected by RLS.
create or replace function public.get_course_lesson_outline(p_course_id uuid)
returns table(
  id uuid,
  module_id uuid,
  title text,
  sort_order integer,
  is_preview boolean,
  release_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, l.module_id, l.title, l.sort_order, l.is_preview, l.release_at
  from public.lessons l
  join public.courses c on c.id = l.course_id
  where l.course_id = p_course_id
    and c.published = true
  order by l.sort_order, l.created_at;
$$;
revoke all on function public.get_course_lesson_outline(uuid) from public;
grant execute on function public.get_course_lesson_outline(uuid) to anon, authenticated;

-- A signed-in student can see the release time of a published lesson without receiving its content or media.
create or replace function public.get_lesson_release_info(p_lesson_id uuid)
returns table(
  course_id uuid,
  course_title text,
  module_title text,
  lesson_title text,
  release_at timestamptz,
  is_preview boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select l.course_id, c.title, m.title, l.title, l.release_at, l.is_preview
  from public.lessons l
  join public.courses c on c.id = l.course_id
  left join public.course_modules m on m.id = l.module_id
  where l.id = p_lesson_id
    and c.published = true
    and (select auth.uid()) is not null
  limit 1;
$$;
revoke all on function public.get_lesson_release_info(uuid) from public;
grant execute on function public.get_lesson_release_info(uuid) to authenticated;
