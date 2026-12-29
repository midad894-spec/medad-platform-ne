-- One globally active faith occasion controls decorative theming across the platform.
create table if not exists public.platform_occasion_settings (
  id boolean primary key default true check (id = true),
  active_occasion text not null default 'none'
    check (active_occasion in ('none','ramadan','eid_fitr','eid_adha')),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
insert into public.platform_occasion_settings (id,active_occasion)
values (true,'none')
on conflict (id) do nothing;

alter table public.platform_occasion_settings enable row level security;
grant select on public.platform_occasion_settings to anon, authenticated;
grant insert, update on public.platform_occasion_settings to authenticated;

drop policy if exists "platform occasion settings public read" on public.platform_occasion_settings;
create policy "platform occasion settings public read"
on public.platform_occasion_settings for select
to anon, authenticated using (true);

drop policy if exists "platform occasion settings admin manage" on public.platform_occasion_settings;
create policy "platform occasion settings admin manage"
on public.platform_occasion_settings for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

comment on table public.platform_occasion_settings is
  'Single active faith occasion used for platform-wide seasonal decoration.';
