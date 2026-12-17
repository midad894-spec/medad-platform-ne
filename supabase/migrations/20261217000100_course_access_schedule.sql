alter table public.courses
  add column if not exists starts_at timestamptz null,
  add column if not exists ends_at timestamptz null;

comment on column public.courses.starts_at is 'Scheduled opening time for course access';
comment on column public.courses.ends_at is 'Scheduled closing time for course access';
