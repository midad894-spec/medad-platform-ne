drop index if exists public.events_activity_event_type_unique;
create unique index events_activity_event_type_unique
  on public.events(activity_id, activity_event_type);
