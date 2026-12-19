alter table public.events
  add column if not exists course_id uuid references public.courses(id) on delete cascade,
  add column if not exists course_event_type text;

create unique index if not exists events_course_event_type_unique
  on public.events(course_id, course_event_type)
  where course_id is not null and course_event_type is not null;

drop policy if exists "course calendar managed by course staff" on public.events;
create policy "course calendar managed by course staff" on public.events
for all to authenticated
using (course_id is not null and has_staff_permission('manage_courses'))
with check (course_id is not null and has_staff_permission('manage_courses'));
