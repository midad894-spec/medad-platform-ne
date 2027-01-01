-- Preserve read access to historical course progress after the course closes.
-- New inserts/updates still require an enrolled student, an open course, and a released lesson.
drop policy if exists medad_progress_self on public.lesson_progress;
drop policy if exists medad_progress_self_read on public.lesson_progress;
drop policy if exists medad_progress_self_insert on public.lesson_progress;
drop policy if exists medad_progress_self_update on public.lesson_progress;

create policy medad_progress_self_read on public.lesson_progress for select to authenticated
using (
 (student_id=(select auth.uid()) and exists (
  select 1 from public.lessons l join public.enrollments e on e.course_id=l.course_id
  where l.id=lesson_progress.lesson_id
   and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
   and e.status in ('active','completed')
 )) or (select public.is_admin())
);

create policy medad_progress_self_insert on public.lesson_progress for insert to authenticated
with check (
 (student_id=(select auth.uid()) and exists (
  select 1 from public.lessons l join public.courses c on c.id=l.course_id
  join public.enrollments e on e.course_id=c.id
  where l.id=lesson_progress.lesson_id and c.published=true and c.status='published'
   and (c.starts_at is null or c.starts_at<=now())
   and (c.ends_at is null or c.ends_at>=now())
   and (l.release_at is null or l.release_at<=now())
   and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
   and e.status in ('active','completed')
 )) or (select public.is_admin())
);

create policy medad_progress_self_update on public.lesson_progress for update to authenticated
using (
 (student_id=(select auth.uid()) and exists (
  select 1 from public.lessons l join public.courses c on c.id=l.course_id
  join public.enrollments e on e.course_id=c.id
  where l.id=lesson_progress.lesson_id and c.published=true and c.status='published'
   and (c.starts_at is null or c.starts_at<=now())
   and (c.ends_at is null or c.ends_at>=now())
   and (l.release_at is null or l.release_at<=now())
   and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
   and e.status in ('active','completed')
 )) or (select public.is_admin())
)
with check (
 (student_id=(select auth.uid()) and exists (
  select 1 from public.lessons l join public.courses c on c.id=l.course_id
  join public.enrollments e on e.course_id=c.id
  where l.id=lesson_progress.lesson_id and c.published=true and c.status='published'
   and (c.starts_at is null or c.starts_at<=now())
   and (c.ends_at is null or c.ends_at>=now())
   and (l.release_at is null or l.release_at<=now())
   and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
   and e.status in ('active','completed')
 )) or (select public.is_admin())
);
