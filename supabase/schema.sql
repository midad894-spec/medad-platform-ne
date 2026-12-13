-- Medad platform schema: run once in Supabase SQL Editor.
create extension if not exists pgcrypto;
create type public.user_role as enum ('student','instructor','admin');
create type public.enrollment_status as enum ('active','completed','suspended');
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade,full_name text not null default '',role public.user_role not null default 'student',created_at timestamptz not null default now());
create table public.courses(id uuid primary key default gen_random_uuid(),title text not null,slug text unique,description text not null default '',level text not null default 'عام',published boolean not null default false,created_by uuid references public.profiles(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.course_modules(id uuid primary key default gen_random_uuid(),course_id uuid not null references public.courses(id) on delete cascade,title text not null,sort_order int not null default 0);
create table public.lessons(id uuid primary key default gen_random_uuid(),module_id uuid not null references public.course_modules(id) on delete cascade,title text not null,content text not null default '',video_url text,sort_order int not null default 0,is_preview boolean not null default false);
create table public.enrollments(id uuid primary key default gen_random_uuid(),student_id uuid not null references public.profiles(id) on delete cascade,course_id uuid not null references public.courses(id) on delete cascade,status public.enrollment_status not null default 'active',enrolled_at timestamptz not null default now(),unique(student_id,course_id));
create table public.lesson_progress(id uuid primary key default gen_random_uuid(),student_id uuid not null references public.profiles(id) on delete cascade,lesson_id uuid not null references public.lessons(id) on delete cascade,completed_at timestamptz not null default now(),unique(student_id,lesson_id));
create table public.quizzes(id uuid primary key default gen_random_uuid(),course_id uuid not null references public.courses(id) on delete cascade,title text not null,pass_percentage int not null default 70 check(pass_percentage between 1 and 100),published boolean not null default false);
create table public.quiz_questions(id uuid primary key default gen_random_uuid(),quiz_id uuid not null references public.quizzes(id) on delete cascade,question text not null,options jsonb not null default '[]',correct_option int not null,sort_order int not null default 0);
create table public.quiz_attempts(id uuid primary key default gen_random_uuid(),quiz_id uuid not null references public.quizzes(id) on delete cascade,student_id uuid not null references public.profiles(id) on delete cascade,score numeric(5,2) not null default 0,passed boolean not null default false,answers jsonb not null default '{}',submitted_at timestamptz not null default now());
create table public.certificate_templates(id uuid primary key default gen_random_uuid(),title text not null,background_path text,completion_required boolean not null default true,min_quiz_score int not null default 0,active boolean not null default true,created_at timestamptz not null default now());
create table public.certificates(id uuid primary key default gen_random_uuid(),student_id uuid not null references public.profiles(id),course_id uuid references public.courses(id),template_id uuid references public.certificate_templates(id),certificate_number text not null unique default ('MD-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),verification_token uuid not null unique default gen_random_uuid(),issue_type text not null check(issue_type in ('manual','automatic')),issued_by uuid references public.profiles(id),issued_at timestamptz not null default now(),pdf_path text,revoked_at timestamptz,metadata jsonb not null default '{}');
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','')); return new; end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;
alter table public.profiles enable row level security;alter table public.courses enable row level security;alter table public.course_modules enable row level security;alter table public.lessons enable row level security;alter table public.enrollments enable row level security;alter table public.lesson_progress enable row level security;alter table public.quizzes enable row level security;alter table public.quiz_questions enable row level security;alter table public.quiz_attempts enable row level security;alter table public.certificate_templates enable row level security;alter table public.certificates enable row level security;
create policy "profiles read self or admin" on public.profiles for select using(id=auth.uid() or public.is_admin());create policy "published courses public" on public.courses for select using(published or public.is_admin());create policy "admin manage courses" on public.courses for all using(public.is_admin()) with check(public.is_admin());
create policy "modules visible for published courses" on public.course_modules for select using(exists(select 1 from public.courses c where c.id=course_id and c.published) or public.is_admin());create policy "admin manage modules" on public.course_modules for all using(public.is_admin()) with check(public.is_admin());
create policy "lessons visible" on public.lessons for select using(is_preview or exists(select 1 from public.course_modules m join public.courses c on c.id=m.course_id where m.id=module_id and c.published and (public.is_admin() or exists(select 1 from public.enrollments e where e.course_id=c.id and e.student_id=auth.uid() and e.status='active'))));create policy "admin manage lessons" on public.lessons for all using(public.is_admin()) with check(public.is_admin());
create policy "student sees own enrollments" on public.enrollments for select using(student_id=auth.uid() or public.is_admin());create policy "admin manages enrollments" on public.enrollments for all using(public.is_admin()) with check(public.is_admin());
create policy "student manages own progress" on public.lesson_progress for all using(student_id=auth.uid() or public.is_admin()) with check(student_id=auth.uid() or public.is_admin());
create policy "published quizzes visible" on public.quizzes for select using(published or public.is_admin());create policy "admin manages quizzes" on public.quizzes for all using(public.is_admin()) with check(public.is_admin());create policy "questions visible with published quiz" on public.quiz_questions for select using(exists(select 1 from public.quizzes q where q.id=quiz_id and q.published) or public.is_admin());create policy "admin manages questions" on public.quiz_questions for all using(public.is_admin()) with check(public.is_admin());
create policy "student sees own attempts" on public.quiz_attempts for select using(student_id=auth.uid() or public.is_admin());create policy "student submits own attempts" on public.quiz_attempts for insert with check(student_id=auth.uid());
create policy "active templates readable" on public.certificate_templates for select using(active or public.is_admin());create policy "admin manages templates" on public.certificate_templates for all using(public.is_admin()) with check(public.is_admin());create policy "student sees own certificates" on public.certificates for select using(student_id=auth.uid() or public.is_admin());create policy "admin issues certificates" on public.certificates for insert with check(public.is_admin());create policy "admin manages certificates" on public.certificates for update using(public.is_admin()) with check(public.is_admin());
create index enrollments_student_idx on public.enrollments(student_id);create index lessons_module_idx on public.lessons(module_id);create index progress_student_idx on public.lesson_progress(student_id);create index certificates_token_idx on public.certificates(verification_token);
-- Public verification exposes only the certificate's intended display fields.
create or replace function public.verify_certificate(p_token uuid)
returns table(certificate_number text,issued_at timestamptz,revoked_at timestamptz,issue_type text,student_name text,course_title text)
language sql stable security definer set search_path=public as $$
 select c.certificate_number,c.issued_at,c.revoked_at,c.issue_type,p.full_name,coalesce(co.title,'')
 from public.certificates c join public.profiles p on p.id=c.student_id left join public.courses co on co.id=c.course_id
 where c.verification_token=p_token limit 1;
$$;
grant execute on function public.verify_certificate(uuid) to anon,authenticated;

-- Quiz answer protection: never expose correct_option to student clients.
revoke all on public.quiz_questions from anon,authenticated;
create or replace function public.get_quiz_questions(p_quiz_id uuid)
returns table(question_id uuid,question text,options jsonb,sort_order int)
language sql stable security definer set search_path=public as $$
 select qq.id,qq.question,qq.options,qq.sort_order from public.quiz_questions qq join public.quizzes q on q.id=qq.quiz_id
 where q.id=p_quiz_id and q.published and (public.is_admin() or exists(select 1 from public.enrollments e where e.course_id=q.course_id and e.student_id=auth.uid() and e.status='active')) order by qq.sort_order;
$$;
grant execute on function public.get_quiz_questions(uuid) to authenticated;
create or replace function public.submit_quiz_attempt(p_quiz_id uuid,p_answers jsonb)
returns table(attempt_id uuid,score numeric,passed boolean)
language plpgsql security definer set search_path=public as $$
declare v_total int; v_correct int; v_pass int; v_score numeric; v_id uuid;
begin
 if auth.uid() is null then raise exception 'authentication required'; end if;
 if not exists(select 1 from public.quizzes q join public.enrollments e on e.course_id=q.course_id where q.id=p_quiz_id and q.published and e.student_id=auth.uid() and e.status='active') then raise exception 'not enrolled or quiz unavailable'; end if;
 select count(*),count(*) filter(where (p_answers->>qq.id::text)::int=qq.correct_option),q.pass_percentage into v_total,v_correct,v_pass from public.quiz_questions qq join public.quizzes q on q.id=qq.quiz_id where q.id=p_quiz_id group by q.pass_percentage;
 if coalesce(v_total,0)=0 then raise exception 'quiz has no questions'; end if;
 v_score=round(v_correct::numeric*100/v_total,2);
 insert into public.quiz_attempts(quiz_id,student_id,score,passed,answers) values(p_quiz_id,auth.uid(),v_score,v_score>=v_pass,p_answers) returning id into v_id;
 return query select v_id,v_score,v_score>=v_pass;
end; $$;
grant execute on function public.submit_quiz_attempt(uuid,jsonb) to authenticated;

-- Automatic certificates: award only after every lesson is complete and each published quiz is passed.
create unique index if not exists one_auto_certificate_per_student_course on public.certificates(student_id,course_id) where issue_type='automatic';
create or replace function public.issue_certificate_if_eligible(p_course_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_student uuid:=auth.uid(); v_total int; v_done int; v_quizzes int; v_passed int; v_certificate uuid; v_template uuid;
begin
 if v_student is null then raise exception 'authentication required'; end if;
 if not exists(select 1 from public.enrollments where student_id=v_student and course_id=p_course_id and status='active') then raise exception 'active enrollment required'; end if;
 select count(*) into v_total from public.lessons l join public.course_modules m on m.id=l.module_id where m.course_id=p_course_id;
 select count(*) into v_done from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id join public.course_modules m on m.id=l.module_id where m.course_id=p_course_id and lp.student_id=v_student;
 if v_total=0 or v_done<v_total then return null; end if;
 select count(*) into v_quizzes from public.quizzes where course_id=p_course_id and published;
 select count(*) into v_passed from public.quizzes q where q.course_id=p_course_id and q.published and exists(select 1 from public.quiz_attempts a where a.quiz_id=q.id and a.student_id=v_student and a.passed);
 if v_passed<v_quizzes then return null; end if;
 select id into v_template from public.certificate_templates where active order by created_at desc limit 1;
 insert into public.certificates(student_id,course_id,template_id,issue_type,metadata)
 values(v_student,p_course_id,v_template,'automatic',jsonb_build_object('source','course_completion'))
 on conflict (student_id,course_id) where issue_type='automatic' do nothing returning id into v_certificate;
 if v_certificate is null then select id into v_certificate from public.certificates where student_id=v_student and course_id=p_course_id and issue_type='automatic' limit 1; end if;
 update public.enrollments set status='completed' where student_id=v_student and course_id=p_course_id;
 return v_certificate;
end; $$;
grant execute on function public.issue_certificate_if_eligible(uuid) to authenticated;

-- Keep answer keys private while allowing administrators to author questions.
drop policy if exists "questions visible with published quiz" on public.quiz_questions;
create policy "only admins read question keys" on public.quiz_questions for select using(public.is_admin());
grant select,insert,update,delete on public.quiz_questions to authenticated;

create or replace function public.get_my_course_progress()
returns table(course_id uuid,total_lessons bigint,completed_lessons bigint,progress_percent int)
language sql stable security definer set search_path=public as $$
 select e.course_id,count(l.id),count(lp.id),case when count(l.id)=0 then 0 else round(count(lp.id)::numeric*100/count(l.id))::int end
 from public.enrollments e left join public.course_modules m on m.course_id=e.course_id left join public.lessons l on l.module_id=m.id left join public.lesson_progress lp on lp.lesson_id=l.id and lp.student_id=e.student_id
 where e.student_id=auth.uid() group by e.course_id;
$$;
grant execute on function public.get_my_course_progress() to authenticated;

create or replace function public.issue_certificate_if_eligible(p_course_id uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_student uuid:=auth.uid(); v_total int; v_done int; v_quizzes int; v_passed int; v_certificate uuid; v_template uuid; v_min_score int:=0;
begin
 if v_student is null then raise exception 'authentication required'; end if;
 if not exists(select 1 from public.enrollments where student_id=v_student and course_id=p_course_id and status='active') then raise exception 'active enrollment required'; end if;
 select id,min_quiz_score into v_template,v_min_score from public.certificate_templates where active order by created_at desc limit 1;
 select count(*) into v_total from public.lessons l join public.course_modules m on m.id=l.module_id where m.course_id=p_course_id;
 select count(*) into v_done from public.lesson_progress lp join public.lessons l on l.id=lp.lesson_id join public.course_modules m on m.id=l.module_id where m.course_id=p_course_id and lp.student_id=v_student;
 if v_total=0 or v_done<v_total then return null; end if;
 select count(*) into v_quizzes from public.quizzes where course_id=p_course_id and published;
 select count(*) into v_passed from public.quizzes q where q.course_id=p_course_id and q.published and exists(select 1 from public.quiz_attempts a where a.quiz_id=q.id and a.student_id=v_student and a.passed and a.score>=coalesce(v_min_score,0));
 if v_passed<v_quizzes then return null; end if;
 insert into public.certificates(student_id,course_id,template_id,issue_type,metadata)
 values(v_student,p_course_id,v_template,'automatic',jsonb_build_object('source','course_completion','min_quiz_score',coalesce(v_min_score,0)))
 on conflict (student_id,course_id) where issue_type='automatic' do nothing returning id into v_certificate;
 if v_certificate is null then select id into v_certificate from public.certificates where student_id=v_student and course_id=p_course_id and issue_type='automatic' limit 1; end if;
 update public.enrollments set status='completed' where student_id=v_student and course_id=p_course_id;
 return v_certificate;
end; $$;

insert into public.certificate_templates(title,completion_required,min_quiz_score,active)
select 'قالب مِداد الافتراضي',true,70,true
where not exists(select 1 from public.certificate_templates);

-- Enrollment is self-service only for published courses; progress requires enrollment.
drop policy if exists "student submits own attempts" on public.quiz_attempts;
revoke insert on public.quiz_attempts from authenticated;
drop policy if exists "student manages own progress" on public.lesson_progress;
create policy "enrolled student records own progress" on public.lesson_progress for all
using(student_id=auth.uid() and exists(select 1 from public.lessons l join public.course_modules m on m.id=l.module_id join public.enrollments e on e.course_id=m.course_id where l.id=lesson_id and e.student_id=auth.uid() and e.status in ('active','completed')) or public.is_admin())
with check(student_id=auth.uid() and exists(select 1 from public.lessons l join public.course_modules m on m.id=l.module_id join public.enrollments e on e.course_id=m.course_id where l.id=lesson_id and e.student_id=auth.uid() and e.status in ('active','completed')) or public.is_admin());
create policy "student enrolls in published courses" on public.enrollments for insert
with check(student_id=auth.uid() and status='active' and exists(select 1 from public.courses c where c.id=course_id and c.published));

alter table public.lessons add column if not exists resource_url text;
