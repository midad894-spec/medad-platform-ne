-- Nightly self-attestation and configurable harvest periods for initiatives.
create table if not exists public.initiative_harvest_periods (
  id uuid primary key default gen_random_uuid(),
  initiative_id uuid not null references public.initiatives(id) on delete cascade,
  title text not null,
  harvest_type text not null check (harvest_type in ('secondary','primary')),
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index if not exists initiative_harvest_periods_lookup_idx
  on public.initiative_harvest_periods(initiative_id, harvest_type, start_date, end_date);
alter table public.initiative_harvest_periods enable row level security;
grant select, insert, update, delete on public.initiative_harvest_periods to authenticated;
drop policy if exists "initiative harvest staff manage" on public.initiative_harvest_periods;
create policy "initiative harvest staff manage" on public.initiative_harvest_periods
for all to authenticated
using (has_staff_permission('manage_initiatives'))
with check (has_staff_permission('manage_initiatives'));
drop policy if exists "initiative harvest participants read" on public.initiative_harvest_periods;
create policy "initiative harvest participants read" on public.initiative_harvest_periods
for select to authenticated
using (exists (
  select 1 from public.initiative_participations p
  where p.initiative_id = initiative_harvest_periods.initiative_id
    and p.user_id = (select auth.uid())
));
comment on table public.initiative_harvest_periods is
  'Configured secondary (weekly/custom) and primary (overall) harvest periods for initiative nightly logs.';

alter table public.initiatives drop constraint if exists initiatives_tracking_mode_check;
alter table public.initiatives add constraint initiatives_tracking_mode_check
  check (tracking_mode in ('yes_no','quantity','both','nightly'));
