drop policy if exists medad_progress_self on public.lesson_progress;

create policy medad_progress_self
on public.lesson_progress
for all
to authenticated
using (
  (
    student_id = (select auth.uid())
    and exists (
      select 1
      from public.lessons l
      join public.enrollments e on e.course_id = l.course_id
      where l.id = lesson_progress.lesson_id
        and e.user_id = (select auth.uid())
        and e.status in ('active', 'completed')
    )
  )
  or (select public.is_admin())
)
with check (
  (
    student_id = (select auth.uid())
    and exists (
      select 1
      from public.lessons l
      join public.enrollments e on e.course_id = l.course_id
      where l.id = lesson_progress.lesson_id
        and e.user_id = (select auth.uid())
        and e.status in ('active', 'completed')
    )
  )
  or (select public.is_admin())
);
