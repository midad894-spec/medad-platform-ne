-- Expand quizzes into a Google-Forms-style assessment builder while retaining legacy quiz rows.
alter table public.quizzes
 add column if not exists description text,
 add column if not exists instructions text,
 add column if not exists time_limit_minutes integer,
 add column if not exists max_attempts integer,
 add column if not exists shuffle_questions boolean not null default false,
 add column if not exists shuffle_options boolean not null default false,
 add column if not exists show_correct_answers boolean not null default true,
 add column if not exists confirmation_message text,
 add column if not exists available_from timestamptz,
 add column if not exists available_until timestamptz;
alter table public.quizzes
 add constraint quizzes_time_limit_nonnegative check(time_limit_minutes is null or time_limit_minutes>=1),
 add constraint quizzes_max_attempts_nonnegative check(max_attempts is null or max_attempts>=1);
alter table public.quiz_questions alter column correct_option drop not null;
alter table public.quiz_questions
 add column if not exists question_type text not null default 'multiple_choice',
 add column if not exists description text,
 add column if not exists required boolean not null default true,
 add column if not exists points numeric(7,2) not null default 1,
 add column if not exists answer_key jsonb,
 add column if not exists image_url text;
update public.quiz_questions
set answer_key=to_jsonb(options ->> correct_option)
where answer_key is null and correct_option is not null and jsonb_typeof(options)='array';
alter table public.quiz_questions
 add constraint quiz_questions_type_check check(question_type in ('multiple_choice','checkboxes','dropdown','short_answer','paragraph','linear_scale','date','time')),
 add constraint quiz_questions_points_check check(points>=0);

drop function if exists public.get_quiz_questions(uuid);
create function public.get_quiz_questions(p_quiz_id uuid)
returns table(question_id uuid,question text,options jsonb,sort_order int,question_type text,description text,is_required boolean,points numeric,image_url text)
language sql stable security definer set search_path=public as $$
 select qq.id,qq.question,qq.options,qq.sort_order,qq.question_type,qq.description,qq.required,qq.points,qq.image_url
 from public.quiz_questions qq join public.quizzes q on q.id=qq.quiz_id
 where q.id=p_quiz_id and q.published
 and (public.is_admin() or exists(select 1 from public.enrollments e where e.course_id=q.course_id and e.student_id=auth.uid() and e.status in ('active','completed')))
 and (q.available_from is null or q.available_from<=now())
 and (q.available_until is null or q.available_until>=now())
 order by qq.sort_order;
$$;
grant execute on function public.get_quiz_questions(uuid) to authenticated;

create or replace function public.submit_quiz_attempt(p_quiz_id uuid,p_answers jsonb)
returns table(attempt_id uuid,score numeric,passed boolean)
language plpgsql security definer set search_path=public as $$
declare
 v_student uuid:=auth.uid();
 v_quiz public.quizzes%rowtype;
 v_question record;
 v_answer jsonb;
 v_expected jsonb;
 v_total numeric:=0;
 v_earned numeric:=0;
 v_correct boolean;
 v_id uuid;
 v_score numeric;
 v_answer_values text[];
 v_expected_values text[];
begin
 if v_student is null then raise exception 'authentication required'; end if;
 select * into v_quiz from public.quizzes where id=p_quiz_id and published;
 if not found then raise exception 'quiz unavailable'; end if;
 if not exists(select 1 from public.enrollments e where e.course_id=v_quiz.course_id and e.student_id=v_student and e.status in ('active','completed'))
 and not public.is_admin() then raise exception 'not enrolled or quiz unavailable'; end if;
 if v_quiz.available_from is not null and now()<v_quiz.available_from then raise exception 'quiz not open yet'; end if;
 if v_quiz.available_until is not null and now()>v_quiz.available_until then raise exception 'quiz has closed'; end if;
 if v_quiz.max_attempts is not null and (select count(*) from public.quiz_attempts a where a.quiz_id=p_quiz_id and a.student_id=v_student)>=v_quiz.max_attempts then raise exception 'maximum attempts reached'; end if;
 for v_question in
  select qq.id,qq.question_type,qq.options,qq.correct_option,qq.answer_key,qq.points,qq.required
  from public.quiz_questions qq where qq.quiz_id=p_quiz_id order by qq.sort_order
 loop
  v_answer:=p_answers->v_question.id::text;
  if v_question.required and (v_answer is null or v_answer='null'::jsonb or v_answer='""'::jsonb or v_answer='[]'::jsonb) then
   raise exception 'required answer missing';
  end if;
  if v_question.question_type='paragraph' then continue; end if;
  if v_question.points<=0 then continue; end if;
  v_total:=v_total+v_question.points;
  v_expected:=v_question.answer_key;
  if v_expected is null and v_question.correct_option is not null and jsonb_typeof(v_question.options)='array' then
   v_expected:=to_jsonb(v_question.options->>v_question.correct_option);
  end if;
  v_correct:=false;
  if v_expected is not null and v_answer is not null then
   if v_question.question_type='short_answer' and jsonb_typeof(v_expected)='array' then
    select exists(select 1 from jsonb_array_elements_text(v_expected) as accepted(answer_text) where lower(trim(accepted.answer_text))=lower(trim(v_answer#>>'{}'))) into v_correct;
   elsif v_question.question_type='checkboxes' then
    select array_agg(answer_text order by answer_text) into v_answer_values from jsonb_array_elements_text(v_answer) as submitted(answer_text);
    select array_agg(answer_text order by answer_text) into v_expected_values from jsonb_array_elements_text(v_expected) as correct(answer_text);
    v_correct:=v_answer_values is not distinct from v_expected_values;
   else
    v_correct:=v_answer=v_expected;
   end if;
  end if;
  if v_correct then v_earned:=v_earned+v_question.points; end if;
 end loop;
 if v_total<=0 then raise exception 'quiz has no automatically gradable points'; end if;
 v_score:=round(v_earned*100/v_total,2);
 insert into public.quiz_attempts(quiz_id,student_id,score,passed,answers)
 values(p_quiz_id,v_student,v_score,v_score>=v_quiz.pass_percentage,p_answers) returning id into v_id;
 return query select v_id,v_score,v_score>=v_quiz.pass_percentage;
end; $$;
grant execute on function public.submit_quiz_attempt(uuid,jsonb) to authenticated;


-- Delegated course managers may manage quiz definitions and review submissions.
-- Correct answer keys remain private to admins and course managers; students receive
-- only the safe question payload through get_quiz_questions().
grant select,insert,update,delete on public.quizzes,public.quiz_questions to authenticated;
grant select,delete on public.quiz_attempts to authenticated;

drop policy if exists "questions visible with published quiz" on public.quiz_questions;\ndrop policy if exists "only admins read question keys" on public.quiz_questions;
create policy "course managers read quiz question keys"
on public.quiz_questions for select to authenticated
using (public.is_admin() or public.has_staff_permission('manage_courses'));

drop policy if exists "staff manages quizzes" on public.quizzes;
create policy "staff manages quizzes"
on public.quizzes for all to authenticated
using (public.has_staff_permission('manage_courses'))
with check (public.has_staff_permission('manage_courses'));

drop policy if exists "staff manages quiz questions" on public.quiz_questions;
create policy "staff manages quiz questions"
on public.quiz_questions for all to authenticated
using (public.has_staff_permission('manage_courses'))
with check (public.has_staff_permission('manage_courses'));

drop policy if exists "staff reads quiz attempts" on public.quiz_attempts;
create policy "staff reads quiz attempts"
on public.quiz_attempts for select to authenticated
using (public.has_staff_permission('manage_courses'));

drop policy if exists "staff deletes quiz attempts" on public.quiz_attempts;
create policy "staff deletes quiz attempts"
on public.quiz_attempts for delete to authenticated
using (public.has_staff_permission('manage_courses'));
