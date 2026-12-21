grant select on table public.homepage_settings to anon, authenticated, service_role;
grant insert, update, delete on table public.homepage_settings to authenticated, service_role;

drop policy if exists "Admins manage homepage settings" on public.homepage_settings;
drop policy if exists "Staff manage homepage settings" on public.homepage_settings;
create policy "Staff manage homepage settings"
on public.homepage_settings
for all
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  )
  or (select public.has_staff_permission('manage_homepage'))
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  )
  or (select public.has_staff_permission('manage_homepage'))
);

alter table public.staff_permissions
  drop constraint if exists staff_permissions_permission_key_check;
alter table public.staff_permissions
  add constraint staff_permissions_permission_key_check
  check (permission_key = any (array[
    'manage_students',
    'manage_enrollments',
    'manage_certificates',
    'manage_courses',
    'manage_operations',
    'manage_initiatives',
    'manage_announcements',
    'manage_notifications',
    'manage_support',
    'manage_reviews',
    'manage_homepage',
    'view_reports'
  ]::text[]));
