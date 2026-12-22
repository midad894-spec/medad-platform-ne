-- Course visibility, book uploads, configurable carousels, and scheduled certificates.
alter table public.courses
  add column if not exists visibility text not null default 'public',
  add column if not exists show_coming_soon boolean not null default false;
alter table public.courses drop constraint if exists courses_visibility_check;
alter table public.courses add constraint courses_visibility_check
  check (visibility in ('public','enrolled','hidden'));

drop policy if exists "medad_courses_public" on public.courses;
drop policy if exists "عرض الدورات المنشورة" on public.courses;
drop policy if exists "Public and enrolled course visibility" on public.courses;
create policy "Public and enrolled course visibility" on public.courses
for select to anon, authenticated
using (
  (published = true and status = 'published' and visibility = 'public')
  or (
    published = true and status = 'published' and visibility = 'enrolled'
    and auth.uid() is not null
    and exists (
      select 1 from public.enrollments e
      where e.course_id = courses.id
        and (e.user_id = auth.uid() or e.student_id = auth.uid())
        and e.status in ('active','completed')
    )
  )
  or public.is_admin()
  or public.has_staff_permission('manage_courses')
  or public.has_staff_permission('manage_enrollments')
  or public.has_staff_permission('manage_certificates')
  or public.has_staff_permission('view_reports')
  or public.has_staff_permission('view_course_progress')
);

alter table public.library_resources
  add column if not exists cover_url text,
  add column if not exists storage_path text;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('medad-library','medad-library',true,52428800,array['application/pdf','image/png','image/jpeg','image/webp'])
on conflict(id) do update set public=true,file_size_limit=52428800,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Medad staff upload library files" on storage.objects;
create policy "Medad staff upload library files" on storage.objects
for insert to authenticated with check (
  bucket_id='medad-library'
  and (public.is_admin() or public.has_staff_permission('manage_operations'))
);
drop policy if exists "Medad staff delete library files" on storage.objects;
create policy "Medad staff delete library files" on storage.objects
for delete to authenticated using (
  bucket_id='medad-library'
  and (public.is_admin() or public.has_staff_permission('manage_operations'))
);

alter table public.certificate_templates
  add column if not exists initiative_id uuid references public.initiatives(id) on delete cascade,
  add column if not exists available_at timestamptz;
create index if not exists certificate_templates_initiative_active_idx
  on public.certificate_templates(initiative_id,active,created_at desc);
create unique index if not exists one_auto_certificate_per_student_initiative
  on public.certificates(student_id,initiative_id)
  where issue_type='automatic' and initiative_id is not null;

create or replace function public.issue_certificate_if_eligible(p_course_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
 v_student uuid := auth.uid();
 v_total int := 0;
 v_done int := 0;
 v_quizzes int := 0;
 v_passed int := 0;
 v_certificate uuid;
 v_template uuid;
 v_min_score int := 0;
 v_issue_mode text;
 v_available_at timestamptz;
begin
 if v_student is null then raise exception 'authentication required'; end if;
 if not exists(select 1 from public.enrollments where (user_id=v_student or student_id=v_student) and course_id=p_course_id and status in ('active','completed')) then
  raise exception 'active enrollment required';
 end if;
 select id into v_certificate from public.certificates
 where student_id=v_student and course_id=p_course_id and issue_type='automatic' limit 1;
 if v_certificate is not null then return v_certificate; end if;
 select id,min_quiz_score,issue_mode,available_at into v_template,v_min_score,v_issue_mode,v_available_at
 from public.certificate_templates
 where active and (course_id=p_course_id or (course_id is null and initiative_id is null))
 order by case when course_id=p_course_id then 1 else 0 end desc,created_at desc limit 1;
 if v_template is null or v_issue_mode='manual' or (v_available_at is not null and v_available_at>now()) then return null; end if;
 if v_issue_mode in ('completion','lessons_only') then
  select count(*) into v_total from public.lessons l where l.course_id=p_course_id;
  select count(distinct lp.lesson_id) into v_done
  from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id
  where l.course_id=p_course_id and lp.student_id=v_student;
  if v_total=0 or v_done<v_total then return null; end if;
 end if;
 if v_issue_mode in ('completion','quiz_score') then
  select count(*) into v_quizzes from public.quizzes where course_id=p_course_id and published;
  if v_issue_mode='quiz_score' and v_quizzes=0 then return null; end if;
  select count(*) into v_passed from public.quizzes q
  where q.course_id=p_course_id and q.published
   and exists(select 1 from public.quiz_attempts a where a.quiz_id=q.id and a.student_id=v_student and a.passed and a.score>=coalesce(v_min_score,0));
  if v_passed<v_quizzes then return null; end if;
 end if;
 insert into public.certificates(user_id,student_id,course_id,template_id,issue_type,metadata)
 values(v_student,v_student,p_course_id,v_template,'automatic',
  jsonb_build_object('source','course_completion','issue_mode',v_issue_mode,'min_quiz_score',coalesce(v_min_score,0)))
 on conflict (student_id,course_id) where issue_type='automatic' do nothing
 returning id into v_certificate;
 if v_certificate is null then
  select id into v_certificate from public.certificates where student_id=v_student and course_id=p_course_id and issue_type='automatic' limit 1;
 end if;
 if v_issue_mode in ('completion','lessons_only') then
  update public.enrollments set status='completed' where (user_id=v_student or student_id=v_student) and course_id=p_course_id;
 end if;
 return v_certificate;
end;
$function$;

create or replace function public.issue_initiative_certificate_if_eligible(p_initiative_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
 v_student uuid := auth.uid();
 v_participation public.initiative_participations%rowtype;
 v_template uuid;
 v_available_at timestamptz;
 v_certificate uuid;
begin
 if v_student is null then raise exception 'authentication required'; end if;
 select * into v_participation from public.initiative_participations
 where initiative_id=p_initiative_id and user_id=v_student and status in ('active','completed')
 limit 1;
 if not found or (v_participation.status<>'completed' and v_participation.progress<100) then return null; end if;
 select id,available_at into v_template,v_available_at from public.certificate_templates
 where active and initiative_id=p_initiative_id
 order by created_at desc limit 1;
 if v_template is null or (v_available_at is not null and v_available_at>now()) then return null; end if;
 select id into v_certificate from public.certificates
 where student_id=v_student and initiative_id=p_initiative_id and issue_type='automatic' limit 1;
 if v_certificate is not null then return v_certificate; end if;
 insert into public.certificates(user_id,student_id,initiative_id,template_id,issue_type,metadata)
 values(v_student,v_student,p_initiative_id,v_template,'automatic',jsonb_build_object('source','initiative_completion'))
 on conflict (student_id,initiative_id) where issue_type='automatic' and initiative_id is not null do nothing
 returning id into v_certificate;
 if v_certificate is null then
  select id into v_certificate from public.certificates where student_id=v_student and initiative_id=p_initiative_id and issue_type='automatic' limit 1;
 end if;
 return v_certificate;
end;
$function$;

revoke all on function public.issue_initiative_certificate_if_eligible(uuid) from public,anon;
grant execute on function public.issue_initiative_certificate_if_eligible(uuid) to authenticated;
