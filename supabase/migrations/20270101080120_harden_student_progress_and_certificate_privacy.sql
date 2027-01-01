-- Prevent students from marking lessons complete before their release date.
drop policy if exists medad_progress_self on public.lesson_progress;
create policy medad_progress_self on public.lesson_progress for all to authenticated
using (
 (student_id=(select auth.uid()) and exists (
  select 1 from public.lessons l join public.enrollments e on e.course_id=l.course_id
  where l.id=lesson_progress.lesson_id
   and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
   and e.status in ('active','completed')
   and (l.release_at is null or l.release_at<=now())
 )) or (select public.is_admin())
)
with check (
 (student_id=(select auth.uid()) and exists (
  select 1 from public.lessons l join public.enrollments e on e.course_id=l.course_id
  where l.id=lesson_progress.lesson_id
   and (e.user_id=(select auth.uid()) or e.student_id=(select auth.uid()))
   and e.status in ('active','completed')
   and (l.release_at is null or l.release_at<=now())
 )) or (select public.is_admin())
);

-- Enforce the course registration closing timestamp at the database boundary.
drop policy if exists "التسجيل في الدورات المنشورة" on public.enrollments;
create policy "التسجيل في الدورات المنشورة" on public.enrollments
for insert to authenticated with check (
 user_id=(select auth.uid()) and student_id=(select auth.uid()) and status='active'
 and exists (
  select 1 from public.courses c where c.id=enrollments.course_id
   and c.published=true and c.status='published' and c.enrollment_open=true
   and (c.registration_closes_at is null or c.registration_closes_at>=now())
 )
);

-- Permit authorized initiative managers to approve or reopen completion.
-- Existing RLS restricts the affected rows to admins/manage_initiatives staff.
grant update (status,progress) on public.initiative_participations to authenticated;

-- Include lessons created without a module in course progress totals.
create or replace function public.get_my_course_progress()
returns table(course_id uuid,total_lessons bigint,completed_lessons bigint,progress_percent integer)
language sql stable security definer set search_path=''
as $function$
 select e.course_id,count(distinct l.id),count(distinct lp.lesson_id),
  case when count(distinct l.id)=0 then 0
   else round(count(distinct lp.lesson_id)::numeric*100/count(distinct l.id))::integer end
 from public.enrollments e
 left join public.lessons l on l.course_id=e.course_id
 left join public.lesson_progress lp on lp.lesson_id=l.id and lp.student_id=e.student_id
 where e.student_id=(select auth.uid()) and e.status in ('active','completed')
 group by e.course_id;
$function$;

-- Public verification confirms authenticity without exposing a full student name.
create or replace function public.verify_certificate(p_token uuid)
returns table(certificate_number text,issued_at timestamptz,revoked_at timestamptz,issue_type text,student_name text,course_title text)
language sql stable security definer set search_path=''
as $function$
 select c.certificate_number,c.issued_at,c.revoked_at,c.issue_type,
  case when p.full_name is null or trim(p.full_name)='' then null else left(trim(p.full_name),1)||'•••' end,
  coalesce(co.title,'')
 from public.certificates c join public.profiles p on p.id=c.student_id
 left join public.courses co on co.id=c.course_id
 where c.verification_token=p_token limit 1;
$function$;