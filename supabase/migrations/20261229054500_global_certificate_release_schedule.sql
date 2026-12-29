-- Global release date for manual and automatic certificates.
alter table public.certificates
  add column if not exists available_at timestamptz;

create table if not exists public.certificate_release_settings (
  id boolean primary key default true check (id = true),
  release_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.certificate_release_settings enable row level security;

drop policy if exists "Certificate release settings readable by certificate staff" on public.certificate_release_settings;
create policy "Certificate release settings readable by certificate staff"
on public.certificate_release_settings for select to authenticated
using (public.is_admin() or public.has_staff_permission('manage_certificates'));

drop policy if exists "Certificate release settings manageable by certificate staff" on public.certificate_release_settings;
create policy "Certificate release settings manageable by certificate staff"
on public.certificate_release_settings for all to authenticated
using (public.is_admin() or public.has_staff_permission('manage_certificates'))
with check (public.is_admin() or public.has_staff_permission('manage_certificates'));

insert into public.certificate_release_settings(id, release_at)
values (true, null)
on conflict (id) do nothing;

create index if not exists certificates_available_at_idx
on public.certificates(available_at)
where available_at is not null;
