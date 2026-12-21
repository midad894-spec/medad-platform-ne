create table if not exists public.activity_kinds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  interaction_mode text not null default 'completion' check (interaction_mode in ('answer','completion','none')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  kind_id uuid not null references public.activity_kinds(id) on delete restrict,
  title text not null,
  description text,
  prompt text,
  options jsonb not null default '[]'::jsonb,
  course_id uuid references public.courses(id) on delete set null,
  starts_at timestamptz,
  ends_at timestamptz,
  is_published boolean not null default false,
  is_visible boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_valid_dates check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

create table if not exists public.activity_submissions (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  response text,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(activity_id,user_id)
);

alter table public.events
  add column if not exists activity_id uuid references public.activities(id) on delete cascade,
  add column if not exists activity_event_type text;

create unique index if not exists events_activity_event_type_unique
  on public.events(activity_id,activity_event_type)
  where activity_id is not null and activity_event_type is not null;

create index if not exists activities_course_id_idx on public.activities(course_id);
create index if not exists activities_starts_at_idx on public.activities(starts_at);
create index if not exists activity_submissions_user_id_idx on public.activity_submissions(user_id);

alter table public.activity_kinds enable row level security;
alter table public.activities enable row level security;
alter table public.activity_submissions enable row level security;

drop policy if exists "Activity kinds are readable" on public.activity_kinds;
create policy "Activity kinds are readable" on public.activity_kinds
for select to anon, authenticated using (is_active or is_admin() or has_staff_permission('manage_operations'));

drop policy if exists "Activity kinds managed by operations staff" on public.activity_kinds;
create policy "Activity kinds managed by operations staff" on public.activity_kinds
for all to authenticated using (is_admin() or has_staff_permission('manage_operations'))
with check (is_admin() or has_staff_permission('manage_operations'));

drop policy if exists "Published activities are visible to eligible members" on public.activities;
create policy "Published activities are visible to eligible members" on public.activities
for select to anon, authenticated using (
  (is_admin() or has_staff_permission('manage_operations'))
  or (
    is_published and is_visible
    and (
      course_id is null
      or exists (
        select 1 from public.enrollments e
        where e.course_id = activities.course_id
          and e.user_id = (select auth.uid())
          and coalesce(e.status,'active') not in ('cancelled','rejected')
      )
    )
  )
);

drop policy if exists "Activities managed by operations staff" on public.activities;
create policy "Activities managed by operations staff" on public.activities
for all to authenticated using (is_admin() or has_staff_permission('manage_operations'))
with check (is_admin() or has_staff_permission('manage_operations'));

drop policy if exists "Members read their own activity submissions" on public.activity_submissions;
create policy "Members read their own activity submissions" on public.activity_submissions
for select to authenticated using (user_id = (select auth.uid()) or is_admin() or has_staff_permission('manage_operations'));

drop policy if exists "Members submit their own activity responses" on public.activity_submissions;
create policy "Members submit their own activity responses" on public.activity_submissions
for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.activities a
    where a.id = activity_id and a.is_published and a.is_visible
      and (a.starts_at is null or a.starts_at <= now())
      and (a.ends_at is null or a.ends_at >= now())
  )
);

drop policy if exists "Members update their own activity responses" on public.activity_submissions;
create policy "Members update their own activity responses" on public.activity_submissions
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Activity calendar managed by operations staff" on public.events;
create policy "Activity calendar managed by operations staff" on public.events
for all to authenticated
using (activity_id is not null and (is_admin() or has_staff_permission('manage_operations')))
with check (activity_id is not null and (is_admin() or has_staff_permission('manage_operations')));


insert into public.activity_kinds (name,slug,description,interaction_mode,is_active)
values
  ('مَن هو؟','من-هو','نشاط معرفي يقوم على قراءة القرائن وإرسال الإجابة.','answer',true),
  ('هِمّة وعمل','همة-وعمل','تحدٍّ عملي يسجّل فيه المشارك إتمام المطلوب.','completion',true)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  interaction_mode = excluded.interaction_mode,
  is_active = true;

grant select on public.activity_kinds, public.activities to anon, authenticated;
grant select, insert, update, delete on public.activity_kinds, public.activities to authenticated;
grant select, insert, update, delete on public.activity_submissions to authenticated;
