grant select on public.student_dashboard_settings to authenticated;
grant insert, update, delete on public.student_dashboard_settings to authenticated;
grant select on public.courses, public.enrollments, public.lessons, public.lesson_progress, public.profiles, public.quiz_attempts to authenticated;

drop policy if exists "Staff manage student dashboard layout" on public.student_dashboard_settings;
create policy "Staff manage student dashboard layout"
on public.student_dashboard_settings for all to authenticated
using (
  exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
  or (select public.has_staff_permission('manage_dashboard_layout'))
)
with check (
  exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
  or (select public.has_staff_permission('manage_dashboard_layout'))
);

drop policy if exists "Staff view course progress courses" on public.courses;
create policy "Staff view course progress courses"
on public.courses for select to authenticated
using ((select public.has_staff_permission('view_course_progress')));

drop policy if exists "Staff view course progress enrollments" on public.enrollments;
create policy "Staff view course progress enrollments"
on public.enrollments for select to authenticated
using ((select public.has_staff_permission('view_course_progress')));

drop policy if exists "Staff view course progress lessons" on public.lessons;
create policy "Staff view course progress lessons"
on public.lessons for select to authenticated
using ((select public.has_staff_permission('view_course_progress')));

drop policy if exists "Staff view course progress records" on public.lesson_progress;
create policy "Staff view course progress records"
on public.lesson_progress for select to authenticated
using ((select public.has_staff_permission('view_course_progress')));

drop policy if exists "Staff view course progress profiles" on public.profiles;
create policy "Staff view course progress profiles"
on public.profiles for select to authenticated
using ((select public.has_staff_permission('view_course_progress')));

drop policy if exists "Staff view course progress quiz attempts" on public.quiz_attempts;
create policy "Staff view course progress quiz attempts"
on public.quiz_attempts for select to authenticated
using ((select public.has_staff_permission('view_course_progress')));

alter table public.staff_permissions
  drop constraint if exists staff_permissions_permission_key_check;
alter table public.staff_permissions
  add constraint staff_permissions_permission_key_check
  check (permission_key = any (array[
    'manage_students','manage_enrollments','manage_certificates','manage_courses',
    'manage_operations','manage_initiatives','manage_announcements','manage_notifications',
    'manage_support','manage_reviews','manage_homepage','manage_dashboard_layout',
    'view_course_progress','view_reports'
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
   'manage_support','manage_reviews','manage_homepage','manage_dashboard_layout',
   'view_course_progress','view_reports'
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
