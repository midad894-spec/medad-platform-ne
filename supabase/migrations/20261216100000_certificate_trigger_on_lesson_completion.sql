-- Make lesson completion itself a database-level certificate checkpoint.
-- The action currently calls the eligibility RPC too; this trigger protects other
-- completion paths (imports, admin updates, future clients) and remains idempotent.
create or replace function public.try_issue_course_certificate_after_lesson()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_course_id uuid;
begin
  if auth.uid() is not null and auth.uid() <> new.student_id then
    return new;
  end if;

  select l.course_id into v_course_id
  from public.lessons l
  where l.id = new.lesson_id;

  if v_course_id is not null then
    perform public.issue_certificate_if_eligible(v_course_id);
  end if;

  return new;
end;
$function$;

drop trigger if exists lesson_progress_auto_certificate on public.lesson_progress;
create trigger lesson_progress_auto_certificate
after insert or update of student_id, lesson_id on public.lesson_progress
for each row
execute function public.try_issue_course_certificate_after_lesson();

revoke all on function public.try_issue_course_certificate_after_lesson() from public, anon, authenticated;
