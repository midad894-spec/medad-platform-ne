drop index if exists public.events_course_event_type_unique;
create unique index events_course_event_type_unique
  on public.events(course_id, course_event_type);
