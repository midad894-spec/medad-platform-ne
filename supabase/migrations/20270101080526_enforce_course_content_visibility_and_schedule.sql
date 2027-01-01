-- Align course modules, lessons, resources, quizzes, and lesson progress with
-- published state, visibility, enrollment, lesson release, and course schedule.

drop policy if exists medad_modules_read on public.course_modules;
create policy medad_modules_read on public.course_modules for select to authenticated
using (
 exists (
  select 1 from public.courses c where c.id=course_modules.course_id
   and c.published=true and c.status='published'
   and (c.starts_at is null or c.starts_at<=now())
   and (c.ends_at is null or c.ends_at>=now())
   and (c.visibility='public' or exists (
    select 1 from public.enrollments e where e.course_id=c.id
     and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
     and e.status in ('active','completed')
   ))
 ) or (select public.is_admin())
);

drop policy if exists "lessons preview enrolled students or admins" on public.lessons;
create policy "lessons preview enrolled students or admins" on public.lessons for select to authenticated
using (
 (release_at is null or release_at<=now())
 and (
  (select public.is_admin())
  or exists (
   select 1 from public.courses c where c.id=lessons.course_id
    and c.published=true and c.status='published'
    and (c.starts_at is null or c.starts_at<=now())
    and (c.ends_at is null or c.ends_at>=now())
    and (
     exists (select 1 from public.enrollments e where e.course_id=c.id
      and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
      and e.status in ('active','completed'))
     or (c.visibility='public' and coalesce(lessons.is_preview,false))
    )
  )
 )
);

drop policy if exists "students read accessible lesson resources" on public.lesson_resources;
create policy "students read accessible lesson resources" on public.lesson_resources for select to authenticated
using (
 (select public.is_admin())
 or exists (
  select 1 from public.lessons l join public.courses c on c.id=l.course_id
  where l.id=lesson_resources.lesson_id
   and (l.release_at is null or l.release_at<=now())
   and c.published=true and c.status='published'
   and (c.starts_at is null or c.starts_at<=now())
   and (c.ends_at is null or c.ends_at>=now())
   and (
    exists (select 1 from public.enrollments e where e.course_id=c.id
     and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
     and e.status in ('active','completed'))
    or (c.visibility='public' and coalesce(l.is_preview,false))
   )
 )
);

drop policy if exists medad_quiz_read on public.quizzes;
create policy medad_quiz_read on public.quizzes for select to authenticated
using (
 (select public.is_admin())
 or (published=true and exists (
  select 1 from public.courses c join public.enrollments e on e.course_id=c.id
  where c.id=quizzes.course_id and c.published=true and c.status='published'
   and (c.starts_at is null or c.starts_at<=now())
   and (c.ends_at is null or c.ends_at>=now())
   and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
   and e.status in ('active','completed')
 ))
);

drop policy if exists medad_progress_self on public.lesson_progress;
create policy medad_progress_self on public.lesson_progress for all to authenticated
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

create or replace function public.get_course_lesson_outline(p_course_id uuid)
returns table(id uuid,module_id uuid,title text,sort_order integer,is_preview boolean,release_at timestamptz)
language sql stable security definer set search_path=''
as $function$
 select l.id,l.module_id,l.title,l.sort_order,l.is_preview,l.release_at
 from public.lessons l join public.courses c on c.id=l.course_id
 where l.course_id=p_course_id and c.published=true and c.status='published'
  and (c.starts_at is null or c.starts_at<=now()) and (c.ends_at is null or c.ends_at>=now())
  and (
   exists (select 1 from public.enrollments e where e.course_id=p_course_id
    and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
    and e.status in ('active','completed'))
   or (c.visibility='public' and coalesce(l.is_preview,false))
   or exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
  )
 order by l.sort_order,l.created_at;
$function$;

create or replace function public.get_lesson_release_info(p_lesson_id uuid)
returns table(course_id uuid,course_title text,module_title text,lesson_title text,release_at timestamptz,is_preview boolean)
language sql stable security definer set search_path=''
as $function$
 select l.course_id,c.title,m.title,l.title,l.release_at,l.is_preview
 from public.lessons l join public.courses c on c.id=l.course_id
 left join public.course_modules m on m.id=l.module_id
 where l.id=p_lesson_id and c.published=true and c.status='published'
  and (c.starts_at is null or c.starts_at<=now()) and (c.ends_at is null or c.ends_at>=now())
  and (
   exists (select 1 from public.enrollments e where e.course_id=l.course_id
    and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
    and e.status in ('active','completed'))
   or (c.visibility='public' and coalesce(l.is_preview,false))
   or exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
  )
 limit 1;
$function$;
