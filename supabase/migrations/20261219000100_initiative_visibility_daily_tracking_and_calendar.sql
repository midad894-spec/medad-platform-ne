-- Initiative visibility, registration windows, daily check-ins and calendar linkage.
alter table public.initiatives
  add column if not exists is_visible boolean not null default true,
  add column if not exists registration_opens_at timestamptz,
  add column if not exists registration_closes_at timestamptz,
  add column if not exists tracking_enabled boolean not null default false,
  add column if not exists tracking_title text not null default 'الورد اليومي',
  add column if not exists tracking_description text not null default 'سجّل إنجاز وردك اليومي.',
  add column if not exists tracking_frequency text not null default 'daily';

alter table public.events
  add column if not exists initiative_id uuid references public.initiatives(id) on delete set null,
  add column if not exists initiative_event_type text;
drop index if exists public.events_initiative_id_unique;
create unique index if not exists events_initiative_event_type_unique
  on public.events(initiative_id, initiative_event_type)
  where initiative_id is not null and initiative_event_type is not null;

create table if not exists public.initiative_daily_logs (
  id uuid primary key default gen_random_uuid(),
  participation_id uuid not null references public.initiative_participations(id) on delete cascade,
  initiative_id uuid not null references public.initiatives(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null default (timezone('Asia/Qatar', now()))::date,
  completed boolean not null default true,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique(participation_id, log_date)
);
create index if not exists initiative_daily_logs_user_date_idx
  on public.initiative_daily_logs(user_id, log_date desc);
alter table public.initiative_daily_logs enable row level security;
grant select, insert, update on public.initiative_daily_logs to authenticated;

drop policy if exists "عرض المبادرات المنشورة" on public.initiatives;
drop policy if exists "members read visible initiatives" on public.initiatives;
create policy "members read visible initiatives" on public.initiatives
for select to anon, authenticated using (
  (is_visible = true and status in ('published','closed'))
  or is_admin() or has_staff_permission('manage_initiatives')
);

drop policy if exists "الانضمام للمبادرات المنشورة" on public.initiative_participations;
drop policy if exists "join open visible initiatives" on public.initiative_participations;
create policy "join open visible initiatives" on public.initiative_participations
for insert to authenticated with check (
  user_id = (select auth.uid()) and status = 'active' and exists (
    select 1 from public.initiatives i
    where i.id = initiative_participations.initiative_id
      and i.status = 'published' and i.is_visible = true
      and (i.registration_opens_at is null or i.registration_opens_at <= now())
      and (i.registration_closes_at is null or i.registration_closes_at >= now())
      and (i.end_date is null or i.end_date >= current_date)
  )
);

drop policy if exists "initiative logs own read" on public.initiative_daily_logs;
create policy "initiative logs own read" on public.initiative_daily_logs
for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "initiative logs own insert" on public.initiative_daily_logs;
create policy "initiative logs own insert" on public.initiative_daily_logs
for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.initiative_participations p
    join public.initiatives i on i.id = p.initiative_id
    where p.id = participation_id and p.user_id = (select auth.uid())
      and p.initiative_id = initiative_daily_logs.initiative_id
      and p.status = 'active' and i.tracking_enabled = true
  )
);
drop policy if exists "initiative logs own update" on public.initiative_daily_logs;
create policy "initiative logs own update" on public.initiative_daily_logs
for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.initiative_participations p
    join public.initiatives i on i.id = p.initiative_id
    where p.id = participation_id and p.user_id = (select auth.uid())
      and p.initiative_id = initiative_daily_logs.initiative_id
      and i.tracking_enabled = true
  )
);
drop policy if exists "staff reads initiative logs" on public.initiative_daily_logs;
create policy "staff reads initiative logs" on public.initiative_daily_logs
for select to authenticated using (
  has_staff_permission('manage_initiatives') or has_staff_permission('view_reports')
);

drop policy if exists "initiative calendar managed by initiative staff" on public.events;
create policy "initiative calendar managed by initiative staff" on public.events
for all to authenticated
using (initiative_id is not null and has_staff_permission('manage_initiatives'))
with check (initiative_id is not null and has_staff_permission('manage_initiatives'));
