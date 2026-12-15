-- Keep automatic issuance idempotent and retryable when the student finishes the quiz after the lessons.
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
begin
  if v_student is null then
    raise exception 'authentication required';
  end if;

  if not exists (
    select 1 from public.enrollments
    where user_id = v_student and course_id = p_course_id
      and status in ('active','completed')
  ) then
    raise exception 'active enrollment required';
  end if;

  -- Return an already issued certificate before evaluating the current template.
  select id into v_certificate
  from public.certificates
  where student_id = v_student and course_id = p_course_id
    and issue_type = 'automatic'
  limit 1;
  if v_certificate is not null then
    return v_certificate;
  end if;

  select id, min_quiz_score, issue_mode
    into v_template, v_min_score, v_issue_mode
  from public.certificate_templates
  where active and (course_id = p_course_id or course_id is null)
  order by case when course_id = p_course_id then 1 else 0 end desc, created_at desc
  limit 1;

  if v_template is null or v_issue_mode = 'manual' then
    return null;
  end if;

  if v_issue_mode in ('completion','lessons_only') then
    select count(*) into v_total
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    where m.course_id = p_course_id;

    select count(distinct lp.lesson_id) into v_done
    from public.lesson_progress lp
    join public.lessons l on l.id = lp.lesson_id
    join public.course_modules m on m.id = l.module_id
    where m.course_id = p_course_id and lp.student_id = v_student;

    if v_total = 0 or v_done < v_total then
      return null;
    end if;
  end if;

  if v_issue_mode in ('completion','quiz_score') then
    select count(*) into v_quizzes
    from public.quizzes
    where course_id = p_course_id and published;

    if v_issue_mode = 'quiz_score' and v_quizzes = 0 then
      return null;
    end if;

    select count(*) into v_passed
    from public.quizzes q
    where q.course_id = p_course_id
      and q.published
      and exists (
        select 1 from public.quiz_attempts a
        where a.quiz_id = q.id
          and a.student_id = v_student
          and a.passed
          and a.score >= coalesce(v_min_score, 0)
      );

    if v_passed < v_quizzes then
      return null;
    end if;
  end if;

  insert into public.certificates(
    user_id, student_id, course_id, template_id, issue_type, metadata
  )
  values (
    v_student, v_student, p_course_id, v_template, 'automatic',
    jsonb_build_object(
      'source','course_completion',
      'issue_mode',v_issue_mode,
      'min_quiz_score',coalesce(v_min_score,0)
    )
  )
  on conflict (student_id, course_id) where issue_type = 'automatic'
  do nothing
  returning id into v_certificate;

  if v_certificate is null then
    select id into v_certificate
    from public.certificates
    where student_id = v_student and course_id = p_course_id
      and issue_type = 'automatic'
    limit 1;
  end if;

  update public.enrollments
  set status = 'completed'
  where user_id = v_student and course_id = p_course_id;

  return v_certificate;
end;
$function$;

-- When a passing attempt is submitted, re-evaluate course eligibility.
-- This covers the case where all lessons were completed before the final quiz.
create or replace function public.try_issue_course_certificate_after_quiz()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_course_id uuid;
begin
  if not new.passed then
    return new;
  end if;

  if auth.uid() is not null and auth.uid() <> new.student_id then
    return new;
  end if;

  select q.course_id into v_course_id
  from public.quizzes q
  where q.id = new.quiz_id and q.published = true;

  if v_course_id is not null then
    perform public.issue_certificate_if_eligible(v_course_id);
  end if;

  return new;
end;
$function$;

drop trigger if exists quiz_attempts_auto_certificate on public.quiz_attempts;
create trigger quiz_attempts_auto_certificate
after insert or update of passed, score on public.quiz_attempts
for each row
when (new.passed = true)
execute function public.try_issue_course_certificate_after_quiz();

revoke all on function public.try_issue_course_certificate_after_quiz() from public, anon, authenticated;
