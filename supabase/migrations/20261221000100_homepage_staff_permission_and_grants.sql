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

create or replace function public.set_staff_permissions(target_user uuid, permission_keys text[])
returns void
language plpgsql
set search_path to 'public'
as $function$
begin
 if not public.is_admin() then
  raise exception 'not authorized' using errcode='42501';
 end if;
 if target_user=auth.uid() or not exists(
  select 1 from public.profiles where id=target_user and role='member'
 ) then
  raise exception 'target must be another member account' using errcode='22023';
 end if;
 if exists(
  select 1 from unnest(coalesce(permission_keys,array[]::text[])) as p
  where p not in (
   'manage_students','manage_enrollments','manage_certificates','manage_courses',
   'manage_operations','manage_initiatives','manage_announcements','manage_notifications',
   'manage_support','manage_reviews','manage_homepage','view_reports'
  )
 ) then
  raise exception 'invalid permission key' using errcode='22023';
 end if;
 delete from public.staff_permissions where user_id=target_user;
 insert into public.staff_permissions(user_id,permission_key,granted_by)
 select target_user,p,auth.uid()
 from (select distinct unnest(coalesce(permission_keys,array[]::text[])) as p) selected;
end;
$function$;

revoke all on function public.set_staff_permissions(uuid,text[]) from public, anon;
grant execute on function public.set_staff_permissions(uuid,text[]) to authenticated;
